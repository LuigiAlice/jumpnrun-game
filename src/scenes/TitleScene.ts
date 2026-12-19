import { FUNGI } from '../art/forestFinds';
import Phaser from 'phaser';
import { MusicPlayer } from '../audio/musicPlayer';
import { BIOME_MUSIC } from '../audio/biomeMusic';
import { isTouchDevice } from '../input/touchControls';
import { type Biome } from '../data/levels/index';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';
import { startGameFromTitle } from '../sceneNav';

interface BiomeButton {
    button: Phaser.GameObjects.Container;
    biomeIndex: number;
    biomeName: string;
}

interface LevelButton {
    button: Phaser.GameObjects.Container;
    levelIndex: number;
    biomeIndex: number;
    levelInBiome: number;
}

export class TitleScene extends Phaser.Scene {
    private audioContext?: AudioContext;
    private musicPlayer?: MusicPlayer;
    private musicGain?: GainNode;
    
    private biomeButtons: BiomeButton[] = [];
    private levelButtons: LevelButton[] = [];
    private selectedBiome: number = 0;
    private selectedLevel: number = 0;
    private startButton!: Phaser.GameObjects.Container;
    private findPreview!: Phaser.GameObjects.Image;
    private findName!: Phaser.GameObjects.Text;
    private levelLabel!: Phaser.GameObjects.Text;
    private levelGrid!: Phaser.GameObjects.Container;
    private backgroundImage!: Phaser.GameObjects.Image;
    private backgroundLayers: Phaser.GameObjects.Image[] = [];
    private readonly BIOME_LABELS = [
        'Blumenwiese', 'Sonnendünen', 'Korallenmeer', 'Schneeflocken', 'Wolkenland',
        'Zauberwald', 'Blütendorf', 'Muschelstrand', 'Spielzeugwerk', 'Glutgarten',
        'Spukschloss', 'Moostempel', 'Wolkenkluft', 'Sternenreich', 'Königsburg',
    ];
    
    private readonly BIOME_NAMES: Biome[] = [
        'grasslands', 'desert', 'water', 'ice-snow', 'sky-clouds',
        'forest', 'village', 'beach-island', 'factory', 'volcano-lava',
        'haunted-mansion', 'ruins', 'canyon-base', 'space-star', 'castle-final'
    ];

    private readonly BIOME_BG_NAMES = [
        'grasslands', 'desert', 'water', 'ice', 'sky',
        'forest', 'village', 'beach', 'factory', 'volcano',
        'haunted', 'ruins', 'canyon', 'space', 'castle'
    ];
    
    private readonly BIOME_COLORS = [
        '#2ecc71', '#f39c12', '#3498db', '#ecf0f1', '#87ceeb',
        '#27ae60', '#8b4513', '#f1c40f', '#7f8c8d', '#e74c3c',
        '#9b59b6', '#d35400', '#c0392b', '#1a1a2e', '#34495e'
    ];

    constructor() {
        super({ key: 'Title' });
    }

    create() {
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.stopMusic, this);
        const centerX = GAME_WIDTH / 2;

        // Reset arrays — bei Scene-Restart (z.B. ESC→Titel) sind sonst alte,
        // zerstörte Game-Objekte enthalten, was zu Fehlern führt.
        this.biomeButtons = [];
        this.levelButtons = [];
        this.selectedBiome = 0;
        this.selectedLevel = 0;

        this.backgroundImage = this.add.image(centerX, GAME_HEIGHT / 2, 'bg_grasslands_0');
        this.backgroundLayers = [];
        const layerY = [320, 360, 400, 440, 480, 520];
        for (let i = 1; i < 7; i++) this.backgroundLayers.push(this.add.image(centerX, layerY[i - 1], `bg_grasslands_${i}`));
        if (isTouchDevice()) {
            this.createTouchMenu();
            return;
        }
        const card = this.add.graphics();
        for (const x of [126, 1074]) {
            card.fillStyle(0x387663, 0.3).fillEllipse(x, 512, 172, 28);
        }
        this.add.image(126, 512, 'title_milli').setOrigin(0.5, 1);
        this.add.image(185, 494, 'wildflower').setScale(1.7);
        this.add.image(1074, 478, 'basket_5').setScale(2.4);
        this.findPreview = this.add.image(1074, 370, 'find_grasslands0').setScale(3);
        this.tweens.add({ targets: this.findPreview, y: 356, duration: 1050, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.findName = this.add.text(1074, 548, '', {
            fontFamily: 'Trebuchet MS, sans-serif', fontSize: '19px', color: '#264c49', stroke: '#fff9e9', strokeThickness: 5,
        }).setOrigin(0.5);
        this.add.image(464, 666, 'find_golden0');
        this.add.text(488, 666, 'Goldpilz sammeln für ein Extraleben', {
            fontFamily: 'Trebuchet MS, sans-serif', fontSize: '16px', color: '#38565a', stroke: '#fff9e9', strokeThickness: 4,
        }).setOrigin(0, 0.5);
        card.fillStyle(0x355568, 0.12).fillRoundedRect(252, 284, 696, 292, 28);
        card.fillStyle(0xfffcf0, 0.93).fillRoundedRect(252, 278, 696, 292, 28);
        card.lineStyle(2, 0xffffff, 0.95).strokeRoundedRect(252, 278, 696, 292, 28);

        this.add.text(centerX, 60, 'Milli und das Zauberkörbchen', {
            fontSize: '48px',
            fontFamily: 'Fredoka, Trebuchet MS, sans-serif',
            color: '#fff4be',
            stroke: '#527e78',
            strokeThickness: 5,
            shadow: { offsetX: 0, offsetY: 5, color: '#7ea88d', blur: 0, fill: true }
        }).setOrigin(0.5);

        // Biome tabs
        this.createBiomeTabs();

        // Level grid
        this.createLevelGrid();

        // Start button
        this.createStartButton();

        // Control help
        this.add.text(centerX, GAME_HEIGHT - 180, '← → Laufen  |  Shift Sprint  |  ↑ / Z Sprung · ↑/↓ Ranken  |  X / Space Zauber', {
            fontSize: '16px',
            color: '#38565a',
            stroke: '#fff9e9',
            strokeThickness: 4
        }).setOrigin(0.5);
        
        // Select first level by default
        this.selectBiome(0);
        this.selectLevel(0);
    }
    
    private createTouchMenu() {
        const menu = document.createElement('section');
        menu.id = 'touch-menu';
        menu.setAttribute('aria-label', 'Levelauswahl');
        menu.innerHTML = `
          <img class="milli" alt="" src="${this.textures.getBase64('title_milli')}">
          <h1>Milli und das Zauberkörbchen</h1>
          <div class="selection">
            <div class="worlds">
              <button id="prev-world" aria-label="Vorherige Welt">‹</button>
              <select id="world-select" aria-label="Welt"></select>
              <button id="next-world" aria-label="Nächste Welt">›</button>
            </div>
            <div class="levels" role="group" aria-label="Level"></div>
            <button id="start-level"></button>
            <div class="find-hint"></div>
          </div>`;
        const select = menu.querySelector('select')!;
        this.BIOME_LABELS.forEach((name, i) => select.add(new Option(`Welt ${i + 1} · ${name}`, String(i))));
        const start = menu.querySelector<HTMLButtonElement>('#start-level')!;
        const levels = menu.querySelector('.levels')!;
        const refresh = () => {
            select.selectedIndex = this.selectedBiome;
            menu.querySelector('.find-hint')!.textContent =
                `${FUNGI[this.BIOME_NAMES[this.selectedBiome]][0]} sammeln · Goldpilz gibt ein Extraleben`;
            Array.from(levels.children).forEach((button, i) =>
                button.setAttribute('aria-pressed', String(i === this.selectedLevel)));
            start.textContent = `Level ${this.selectedBiome + 1}–${this.selectedLevel + 1} spielen  ▶`;
        };
        const chooseWorld = (index: number) => {
            const count = this.BIOME_NAMES.length;
            this.selectBiome((index + count) % count);
            this.startMusic();
            refresh();
        };
        select.onchange = () => chooseWorld(select.selectedIndex);
        menu.querySelector<HTMLButtonElement>('#prev-world')!.onclick = () => chooseWorld(this.selectedBiome - 1);
        menu.querySelector<HTMLButtonElement>('#next-world')!.onclick = () => chooseWorld(this.selectedBiome + 1);
        for (let i = 0; i < 6; i++) {
            const button = document.createElement('button');
            button.dataset.level = button.textContent = String(i + 1);
            button.setAttribute('aria-label', `Level ${i + 1}`);
            button.onclick = () => {
                this.selectLevel(i);
                this.startMusic();
                refresh();
            };
            levels.append(button);
        }
        start.onclick = () => this.launchSelectedLevel();
        refresh();
        document.body.append(menu);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => menu.remove());
    }

    private createBiomeTabs() {
        const cols = 5;
        const tabWidth = 200;
        const tabHeight = 30;
        const gapX = 20;
        const gapY = 10;
        const startX = GAME_WIDTH / 2 - (cols - 1) * (tabWidth + gapX) / 2;
        const startY = 120;
        
        this.BIOME_NAMES.forEach((biome, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = startX + col * (tabWidth + gapX);
            const y = startY + row * (tabHeight + gapY);
            
            const tab = this.add.container(x, y);
            
            const bg = this.add.graphics();
            this.drawBiomeTab(bg, i, false);

            const text = this.add.text(0, 0, this.BIOME_LABELS[i], {
                fontSize: '11px',
                fontFamily: 'Fredoka, Trebuchet MS, sans-serif',
                color: '#38565a'
            }).setOrigin(0.5);
            
            tab.add([bg, text]);
            tab.setSize(tabWidth, tabHeight);
            tab.setInteractive({ useHandCursor: true });
            
            tab.on('pointerover', () => this.drawBiomeTab(bg, i, this.selectedBiome === i, true));
            tab.on('pointerout', () => this.drawBiomeTab(bg, i, this.selectedBiome === i));

            tab.on('pointerdown', () => {
                this.selectBiome(i);
                this.startMusic();
            });
            
            this.biomeButtons.push({ button: tab, biomeIndex: i, biomeName: biome });
        });
    }
    
    private createLevelGrid() {
        this.levelGrid = this.add.container(GAME_WIDTH / 2, 380);
        
        const cols = 3;
        const rows = 2;
        const btnWidth = 180;
        const btnHeight = 80;
        const gapX = 30;
        const gapY = 25;
        
        for (let biome = 0; biome < 15; biome++) {
            for (let level = 0; level < 6; level++) {
                const col = level % cols;
                const row = Math.floor(level / cols);
                const x = (col - 1) * (btnWidth + gapX);
                const y = (row - 0.5) * (btnHeight + gapY);
                
                const levelIndex = biome * 6 + level;
                const biomeNo = biome + 1;
                const levelNo = level + 1;
                const label = this.BIOME_LABELS[biome];
                
                const container = this.add.container(x, y);
                container.setVisible(false);
                
                const bg = this.add.graphics();
                this.drawLevelButton(bg, btnWidth, btnHeight, false, biome);
                
                const text = this.add.text(0, -10, label, {
                    fontSize: '16px',
                    fontFamily: 'Fredoka, Trebuchet MS, sans-serif',
                    color: '#38565a'
                }).setOrigin(0.5);
                
                const numText = this.add.text(0, 18, `${biomeNo} – ${levelNo}`, {
                    fontSize: '24px',
                    fontFamily: 'Fredoka, Trebuchet MS, sans-serif',
                    color: '#68817d'
                }).setOrigin(0.5);
                
                container.add([bg, text, numText]);
                container.setSize(btnWidth, btnHeight);
                container.setInteractive({ useHandCursor: true });
                
                container.on('pointerover', () => {
                    if (this.selectedBiome === biome && this.selectedLevel === level) return;
                    this.drawLevelButton(bg, btnWidth, btnHeight, true, biome);
                });
                
                container.on('pointerout', () => {
                    if (this.selectedBiome === biome && this.selectedLevel === level) return;
                    this.drawLevelButton(bg, btnWidth, btnHeight, false, biome);
                });
                
                container.on('pointerdown', () => {
                    this.selectBiome(biome);
                    this.selectLevel(level);
                    this.startMusic();
                });
                
                this.levelGrid.add(container);
                this.levelButtons.push({
                    button: container,
                    levelIndex,
                    biomeIndex: biome,
                    levelInBiome: level
                });
            }
        }
    }
    
    private drawBiomeTab(bg: Phaser.GameObjects.Graphics, index: number, selected: boolean, hover = false) {
        const accent = Phaser.Display.Color.HexStringToColor(this.BIOME_COLORS[index]).color;
        bg.clear();
        bg.fillStyle(0x38565a, 0.12).fillRoundedRect(-100, -11, 200, 30, 11);
        bg.fillStyle(selected || hover ? 0xfff0bd : 0xfffcf3, 0.96).fillRoundedRect(-100, -15, 200, 30, 11);
        bg.lineStyle(selected ? 3 : 1.5, accent, selected ? 0.9 : 0.5).strokeRoundedRect(-100, -15, 200, 30, 11);
        bg.fillStyle(accent, 0.8).fillCircle(-87, 0, 4);
    }

    private drawLevelButton(bg: Phaser.GameObjects.Graphics, w: number, h: number, hover: boolean, biome: number) {
        const accent = Phaser.Display.Color.HexStringToColor(this.BIOME_COLORS[biome]).color;
        bg.clear();
        bg.fillStyle(0x547478, 0.15).fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 20);
        bg.fillStyle(hover ? 0xffecb8 : 0xffffff, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 20);
        bg.fillStyle(accent, 0.10).fillRoundedRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 18);
        bg.lineStyle(hover ? 3 : 2, accent, hover ? 0.85 : 0.35).strokeRoundedRect(-w / 2, -h / 2, w, h, 20);
    }

    private createStartButton() {
        this.startButton = this.add.container(GAME_WIDTH / 2, 530);
        
        const bg = this.add.graphics();
        bg.fillStyle(0x61bfa0, 1);
        bg.fillRoundedRect(-140, -30, 280, 60, 15);
        bg.lineStyle(4, 0x458c82, 1);
        bg.strokeRoundedRect(-140, -30, 280, 60, 15);
        
        this.levelLabel = this.add.text(0, -5, 'grasslands-1.1', {
            fontSize: '24px',
            fontFamily: 'Fredoka, Trebuchet MS, sans-serif',
            color: '#38565a'
        }).setOrigin(0.5);
        
        const hint = this.add.text(0, 18, 'KLICKEN ZUM START', {
            fontSize: '12px',
            fontFamily: 'Fredoka, Trebuchet MS, sans-serif',
            color: '#efffe5'
        }).setOrigin(0.5);
        
        this.startButton.add([bg, this.levelLabel, hint]);
        this.startButton.setSize(280, 60);
        this.startButton.setInteractive({ useHandCursor: true });
        
        this.startButton.on('pointerover', () => {
            const bg = this.startButton.getAt(0) as Phaser.GameObjects.Graphics;
            bg.clear();
            bg.fillStyle(0x458c82, 1);
            bg.fillRoundedRect(-140, -30, 280, 60, 15);
            bg.lineStyle(4, 0x61bfa0, 1);
            bg.strokeRoundedRect(-140, -30, 280, 60, 15);
        });
        
        this.startButton.on('pointerout', () => {
            const bg = this.startButton.getAt(0) as Phaser.GameObjects.Graphics;
            bg.clear();
            bg.fillStyle(0x61bfa0, 1);
            bg.fillRoundedRect(-140, -30, 280, 60, 15);
            bg.lineStyle(4, 0x458c82, 1);
            bg.strokeRoundedRect(-140, -30, 280, 60, 15);
        });
        
        this.startButton.on('pointerdown', () => this.launchSelectedLevel());
    }

    private launchSelectedLevel() {
        this.stopMusic();
        startGameFromTitle(this.game, {
            levelIndex: this.selectedBiome * 6 + this.selectedLevel,
            lives: 3,
            score: 0,
        });
    }
    
    private selectBiome(biome: number) {
        this.biomeButtons.forEach((b, i) => this.drawBiomeTab(b.button.getAt(0) as Phaser.GameObjects.Graphics, i, i === biome));

        // Show/hide level buttons for this biome
        this.levelButtons.forEach((lb) => {
            const visible = lb.biomeIndex === biome;
            lb.button.setVisible(visible);
        });

        // Update background to match biome
        const biomeBgName = 'bg_' + this.BIOME_BG_NAMES[biome] + '_0';
        this.backgroundImage.setTexture(biomeBgName);
        this.backgroundLayers.forEach((layer, i) => layer.setTexture(`bg_${this.BIOME_BG_NAMES[biome]}_${i + 1}`));
        
        // Try to keep selected level if same biome, otherwise select first
        if (this.selectedBiome !== biome) {
            this.selectedLevel = 0;
        }
        this.selectedBiome = biome;
        if (this.findPreview?.active) {
            this.findPreview.setTexture(`find_${this.BIOME_NAMES[biome]}0`);
            this.findName.setText(FUNGI[this.BIOME_NAMES[biome]][0]);
        }
        
        this.selectLevel(this.selectedLevel);
    }
    
    private selectLevel(level: number) {
        this.selectedLevel = level;
        this.updateLevelSelection();
        
        // Update start button label
        const biomeNo = this.selectedBiome + 1;
        const levelNo = this.selectedLevel + 1;
        const label = `Welt ${biomeNo} · Level ${levelNo}`;
        if (this.levelLabel?.active) this.levelLabel.setText(label);
    }
    
    private updateLevelSelection() {
        this.levelButtons.forEach((lb) => {
            if (lb.biomeIndex !== this.selectedBiome) return;
            
            const isSelected = lb.levelInBiome === this.selectedLevel;
            const bg = lb.button.getAt(0) as Phaser.GameObjects.Graphics;
            const btnWidth = 180;
            const btnHeight = 80;
            
            this.drawLevelButton(bg, btnWidth, btnHeight, isSelected, this.selectedBiome);
        });
    }
    
    private startMusic() {
        const biome = this.BIOME_NAMES[this.selectedBiome];
        try {
            if (!this.audioContext) {
                const AudioCtor = window.AudioContext || (window as any).webkitAudioContext;
                const context: AudioContext = new AudioCtor();
                this.audioContext = context;
                this.musicGain = context.createGain();
                this.musicGain.gain.value = 0.44;
                this.musicGain.connect(context.destination);
                this.musicPlayer = new MusicPlayer(context, this.musicGain);
            }
            if (this.audioContext.state === 'suspended') {
                void this.audioContext.resume().catch(() => {});
            }
            if (this.musicPlayer?.getBiome() !== biome) {
                this.musicPlayer?.start(BIOME_MUSIC[biome], biome);
            }
        } catch {
            this.stopMusic();
        }
    }

    private stopMusic() {
        this.musicPlayer?.stop();
        this.musicGain?.disconnect();
        void this.audioContext?.close().catch(() => {});
        this.musicPlayer = undefined;
        this.musicGain = undefined;
        this.audioContext = undefined;
    }
}
