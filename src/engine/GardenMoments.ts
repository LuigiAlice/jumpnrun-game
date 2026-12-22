import type Phaser from 'phaser';
import type { LevelData } from '../data/levels';
import { GARDEN_MOMENTS, MOMENT_PALETTES, type MomentAction } from './GardenMomentData';
import { drawGardenArt } from './GardenMomentArt';
import { drawGardenReaction } from './GardenReactions';
import {
  advanceMoment, COLLECT_HEIGHTS, FEED_HEIGHTS, findMomentSite, followOffset, initialMoment, MARKS, MELODY_ORDER, timingLit,
  type MomentSite,
} from './GardenMomentRules';

const HINTS: Record<MomentAction, string> = {
  bloom: 'Auf allen drei Blüten landen',
  race: 'Am ersten Zeichen starten, springen und am Korb landen',
  knock: 'Im hellen Zeitfenster zweimal am Stamm abspringen',
  feed: 'Die drei Schnäbel nacheinander füttern · Sprung halten',
  melody: 'Die Lichtfolge ansehen und auf den Pfeifen nachspielen',
  land: 'Auf beiden Zeichen landen',
  trace: 'Den Zeichen folgen',
  turn: 'Hin und zurück laufen',
  hold: 'Auf dem Zeichen kurz stehen bleiben',
  jump: 'Die Lichtpunkte berühren · Sprung halten',
  follow: 'Beim wandernden Motiv bleiben',
  push: 'Das Motiv nach rechts rollen',
  echo: 'Beide Zeichen besuchen und das Echo ansehen',
  timing: 'Im Lichtbogen springen',
  choose: 'Eine Seite besuchen und zur Mitte zurückkehren',
  shoot: 'Mit dem Zauberstab oder im Sprung treffen',
  collect: 'Drei Lichtpunkte berühren · Sprung halten',
};
const sites = new Map<number, MomentSite | undefined>();

/** One optional, repeatable scene per level. All marks are drawn on real terrain. */
export class GardenMoments {
  private readonly art: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private readonly site?: MomentSite;
  private readonly spec;
  private readonly levelId;
  private readonly palette;
  private state = initialMoment();
  private finishedAt = 0;
  private clock = 0;
  private destroyed = false;

  constructor(scene: Phaser.Scene, private readonly player: Phaser.Physics.Arcade.Sprite, level: LevelData,
    private readonly note: (step: number) => void = () => {}) {
    this.levelId = level.id;
    this.spec = GARDEN_MOMENTS[level.id - 1];
    this.palette = MOMENT_PALETTES[Math.floor((level.id - 1) / 6)];
    if (!sites.has(level.id)) sites.set(level.id, findMomentSite(level));
    this.site = sites.get(level.id);
    this.art = scene.add.graphics().setDepth(-1);
    this.label = scene.add.text(0, 0, '', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '15px', align: 'center',
      color: '#fff5ce', backgroundColor: '#40344c', padding: { x: 8, y: 4 },
    }).setOrigin(0.5, 1).setDepth(9).setVisible(false);
  }

  get hasResponded(): boolean { return this.state.complete; }

  update(delta: number, shots: readonly Phaser.GameObjects.GameObject[] = []): void {
    if (this.destroyed || !this.site || !this.spec || !this.palette) return;
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (!body?.enable) return;
    const { x, floor } = this.site;
    const dx = body.center.x - x;
    const near = Math.abs(dx) < 730 && Math.abs(body.bottom - floor) < 480;
    this.art.clear();
    this.label.setVisible(false);
    if (!near) return;

    this.clock += Math.max(0, Math.min(delta, 100));
    const before = this.state;
    const localShots = this.spec.action === 'shoot' ? shots.flatMap(shot => {
      const sprite = shot as Phaser.Physics.Arcade.Sprite;
      return sprite.active && sprite.body?.enable ? [{ x: sprite.x - x, y: sprite.y - floor }] : [];
    }) : [];
    const bodySample = {
      x: dx, top: body.top - floor, bottom: body.bottom - floor,
      vx: body.velocity.x, vy: body.velocity.y,
      grounded: body.blocked.down || body.touching.down,
    };
    // Let the player reach the pipes before the demonstration begins.
    const active = this.spec.action !== 'melody' || Math.abs(dx) < 190;
    if (active) this.state = advanceMoment(this.spec.action, before, bodySample, delta, localShots);
    if (active && this.spec.action === 'melody' && !before.complete && !before.choice) {
      const oldNote = Math.floor(before.held / 600);
      const newNote = Math.floor(this.state.held / 600);
      if (before.elapsed === 0 || (newNote !== oldNote && newNote < 3)) this.note(MELODY_ORDER[newNote]);
    }
    if (!before.complete && this.state.complete) this.finishedAt = this.clock;
    if (!before.complete && (this.state.complete || this.state.step !== before.step ||
        this.state.found !== before.found || this.state.choice !== before.choice)) {
      this.note(this.state.complete ? 3 : Math.min(2, this.state.step));
    }
    this.draw(x, floor);
    if (Math.abs(dx) < 235 && Math.abs(body.bottom - floor) < 200) {
      this.label.setPosition(x, floor - 151).setVisible(true)
        .setText(this.state.complete ? this.spec.name + ' · Entdeckt' : this.spec.name + '\n' + HINTS[this.spec.action]);
    }
  }

  private draw(x: number, floor: number): void {
    const g = this.art;
    const [base, light, accent] = this.palette;
    const s = this.state, action = this.spec.action;
    const age = s.complete ? Math.max(0, this.clock - this.finishedAt) : 0;
    const reaction = s.complete ? Math.min(1, age / 700) : 0;
    const mark = (dx: number, dy: number, lit: boolean, radius = 15) => {
      const px = x + dx, py = floor + dy;
      g.lineStyle(4, 0x40344c, .7).strokeEllipse(px, py, radius * 2 + 3, 10);
      g.lineStyle(2, lit ? light : accent, .95).strokeEllipse(px, py, radius * 2, 8);
      g.fillStyle(lit ? light : base, .65).fillEllipse(px, py, radius * 1.4, 5);
    };
    const mote = (dx: number, dy: number, lit: boolean) => {
      g.lineStyle(2, lit ? light : accent, .9).strokeCircle(x + dx, floor + dy, 10);
      g.fillStyle(lit ? light : base, .9).fillCircle(x + dx, floor + dy, lit ? 5 : 6);
      g.fillStyle(0xffffff, .7).fillCircle(x + dx - 2, floor + dy - 2, 2);
    };
    switch (action) {
      case 'bloom':
        [-65, 0, 65].forEach((dx, i) => {
          mark(dx, -1, s.step > i);
          if (s.step > i) drawGardenArt(g, 'flower', x + dx, floor - 4, this.palette, this.clock, 0, .35 + i * .12);
        });
        break;
      case 'race':
        mark(-75, -1, s.step > 0);
        drawGardenArt(g, 'tree', x - 96, floor - 3, this.palette, this.clock, 0, .55);
        // The basket stays at the finish while the apple rolls toward it.
        g.fillStyle(base, .9).fillRoundedRect(x + 49, floor - 20, 33, 18, 5);
        g.lineStyle(2, light).strokeRoundedRect(x + 49, floor - 20, 33, 18, 5);
        g.save().translateCanvas(x + s.ball, floor - 15).rotateCanvas((s.ball + 65) / 15);
        drawGardenArt(g, 'fruit', 0, 15, this.palette, this.clock, 0, .48);
        g.restore();
        break;
      case 'knock':
        drawGardenArt(g, 'wood', x, floor - 2, this.palette, this.clock, s.step / 2, .8);
        mark(0, -1, timingLit(s.elapsed));
        for (let i = 0; i < 2; i++) g.lineStyle(2, s.step > i ? light : accent, .9)
          .strokeCircle(x - 9 + i * 18, floor - 55, 5);
        break;
      case 'feed':
        [-75, 0, 75].forEach((dx, i) => {
          const y = floor - FEED_HEIGHTS[i] + 18;
          drawGardenArt(g, 'bird', x + dx, y, this.palette, this.clock, s.step > i ? 1 : 0, .48);
          g.lineStyle(2, s.step > i ? light : accent, .9).strokeCircle(x + dx, floor - FEED_HEIGHTS[i], 9);
        });
        break;
      case 'melody':
        MARKS.forEach((dx, i) => {
          const lit = s.choice ? MELODY_ORDER.slice(0, s.step).includes(i as 0 | 1 | 2)
            : MELODY_ORDER[Math.min(2, Math.floor(s.held / 600))] === i;
          g.fillStyle(lit ? light : base, .9).fillRoundedRect(x + dx - 10, floor - 32, 20, 32, 5);
          g.lineStyle(2, accent, .9).strokeRoundedRect(x + dx - 10, floor - 32, 20, 32, 5);
          mark(dx, -1, lit);
        });
        break;
      case 'land': [-65, 65].forEach((dx, i) => mark(dx, -1, s.step > i)); break;
      case 'trace': MARKS.forEach((dx, i) => mark(dx, -1, s.step > i)); break;
      case 'turn': [-75, 75].forEach((dx, i) => mark(dx, -1, s.step > i)); break;
      case 'hold':
        mark(0, -1, s.held > 0, 24);
        if (s.held) g.lineStyle(3, light, .9).strokeCircle(x, floor - 19, 9 + 12 * Math.min(1, s.held / 850));
        break;
      case 'jump': mote(-40, -78, s.step > 0); mote(40, -96, s.step > 1); break;
      case 'collect':
        MARKS.forEach((dx, i) => mote(dx, -COLLECT_HEIGHTS[i], !!(s.found & (1 << i))));
        break;
      case 'follow': mote(followOffset(s.elapsed), -35, s.held > 0); break;
      case 'push': mark(80, -1, s.complete); break;
      case 'echo':
        mark(-75, -1, s.step > 0); mark(75, -1, s.step > 1);
        if (s.step === 2) mote(-75 + (1 - s.echo) * 150, -28, true);
        break;
      case 'timing':
        mark(0, -1, timingLit(s.elapsed), 25);
        g.lineStyle(3, timingLit(s.elapsed) ? light : accent, timingLit(s.elapsed) ? 1 : .35)
          .beginPath().arc(x, floor - 12, 31, Math.PI, Math.PI * 2).strokePath();
        break;
      case 'choose': [-75, 0, 75].forEach(dx => mark(dx, -1, dx === 0 ? s.complete : s.choice === Math.sign(dx))); break;
      case 'shoot': mote(0, -52, s.complete); mark(0, -1, s.complete); break;
    }

    const moving = action === 'push' || action === 'follow';
    const artX = x + (action === 'push' ? s.ball : action === 'follow' ? followOffset(s.elapsed) : 0);
    const artY = floor + (moving ? (action === 'follow' ? -38 : -2) : -111);
    if (!['bloom', 'race', 'knock', 'feed', 'melody'].includes(action)) {
      drawGardenArt(g, this.spec.art, artX, artY, this.palette, this.clock, reaction, moving ? .72 : .85 + reaction * .18);
    }

    if (s.complete) {
      drawGardenReaction(g, this.levelId, x, floor, this.clock, age);
      // The short celebration remains visible until Milli leaves the scene.
      const pulse = Math.min(1, age / 1100);
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI * 2 / 10 + Math.sin(this.clock / 500) * .1;
        const radius = 15 + pulse * (30 + (i % 3) * 8);
        const px = artX + Math.cos(a) * radius;
        const py = artY - 24 + Math.sin(a) * radius * .55;
        g.fillStyle(i % 2 ? light : accent, .85).fillCircle(px, py, 2 + (i % 2));
      }
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.art.destroy();
    this.label.destroy();
  }
}
