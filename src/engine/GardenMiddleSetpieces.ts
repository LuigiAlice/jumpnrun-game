import type Phaser from 'phaser';
import type { LevelData } from '../data/levels';
import { findFormPocket, type FormPocket } from './TemporaryFormRules';

type Kind = 'train' | 'basalt' | 'arch';
const rooms: Record<number, { kind: Kind; title: string }> = {
  54: { kind: 'train', title: 'Spielzeuglok' },
  56: { kind: 'basalt', title: 'Basaltbrücke' },
  68: { kind: 'arch', title: 'Zeitbogen' },
};
const deckHeight = 84;
const deckLeft = 52, deckRight = 260;
const coolingTime = 4400;
const assemblyTime = 480;
const loadTime = 750;

export interface MiddleRoomState {
  kind: Kind;
  phase: 'waiting' | 'building' | 'crossing' | 'done';
  elapsed: number;
  marks: number;
}
export interface MiddleContact {
  /** Local coordinates relative to the left edge and the safe floor. */
  x: number;
  feet: number;
  height: number;
  grounded: boolean;
}

export function startMiddleRoom(kind: Kind): MiddleRoomState {
  return { kind, phase: 'waiting', elapsed: 0, marks: 0 };
}

export function deckReady(state: MiddleRoomState) {
  return state.phase === 'crossing' || state.phase === 'done';
}

/** The train parts move with the belt. The other bridges have fixed footfall marks. */
export function middleTargets(state: MiddleRoomState): number[] {
  return state.kind === 'train'
    ? [100, 200].map(x => x + 24 * Math.sin(state.elapsed / 470))
    : [82, 158, 234];
}

export function stepMiddleRoom(state: MiddleRoomState, contact: MiddleContact, delta: number): MiddleRoomState {
  const { x, feet, height, grounded } = contact;
  const dt = Math.max(0, delta);
  const elapsed = state.elapsed + dt;
  const onFloor = grounded && Math.abs(feet) < 5;
  if (state.phase === 'done') return { ...state, elapsed };
  if (state.phase === 'waiting') {
    // Stand under the crane, step on the water valve or touch the pendulum in midair.
    if (state.kind === 'train') {
      if (!onFloor || x > 58 || x < 0) return { ...state, elapsed: 0 };
      if (elapsed < loadTime) return { ...state, elapsed };
    } else if (state.kind === 'basalt') {
      if (!onFloor || Math.abs(x - 76) > 22) return { ...state, elapsed };
    } else if (grounded || Math.abs(x - 64) > 30 || feet > 151 || feet + height < 117) {
      return { ...state, elapsed };
    }
    return { ...state, phase: 'building', elapsed: 0 };
  }
  if (state.phase === 'building') {
    if (elapsed < assemblyTime) return { ...state, elapsed };
    return { ...state, phase: 'crossing', elapsed: 0 };
  }
  if (state.kind === 'basalt' && elapsed >= coolingTime) return startMiddleRoom('basalt');
  const targets = middleTargets({ ...state, elapsed });
  let marks = state.marks;
  if (grounded && Math.abs(feet - deckHeight) < 5 && Math.abs(x - targets[marks]) <= 23) marks++;
  if (onFloor && state.kind !== 'train') marks = 0;
  return marks === targets.length ? { ...state, phase: 'done', marks, elapsed: 0 } : { ...state, marks, elapsed };
}

const ink = 0x33445a, sun = 0xffdd74, teal = 0x77eddb, red = 0xff8664;
type Body = Phaser.Physics.Arcade.Body;

/** The original floor always stays in place. Only the player can land on the bonus shelf. */
export class GardenMiddleSetpieces {
  static create(scene: Phaser.Scene, player: Phaser.Physics.Arcade.Sprite, level: LevelData,
    note: (step: number) => void, reward: () => void): GardenMiddleSetpieces | undefined {
    const room = rooms[level.id];
    const site = room && findFormPocket(level);
    if (site) return new GardenMiddleSetpieces(scene, player, site, room, note, reward);
  }

  private readonly art: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private readonly shelf: Phaser.GameObjects.Rectangle;
  private readonly deck: Phaser.Physics.Arcade.StaticBody;
  private readonly collider: Phaser.Physics.Arcade.Collider;
  private state?: MiddleRoomState;
  private down = false;
  private awarded = false;

  private constructor(scene: Phaser.Scene, private player: Phaser.Physics.Arcade.Sprite,
    private site: FormPocket, private room: { kind: Kind; title: string },
    private note: (step: number) => void, private reward: () => void) {
    const { x, floor } = site;
    this.art = scene.add.graphics().setPosition(x, floor).setDepth(-1);
    this.label = scene.add.text(0, 0, '', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '15px',
      color: '#fff3cb', stroke: '#283552', strokeThickness: 4, align: 'center',
    }).setOrigin(.5, 1).setDepth(12);
    this.shelf = scene.add.rectangle(x + (deckLeft + deckRight) / 2, floor - deckHeight + 7,
      deckRight - deckLeft, 14).setVisible(false);
    scene.physics.add.existing(this.shelf, true);
    this.deck = this.shelf.body as Phaser.Physics.Arcade.StaticBody;
    this.deck.enable = false;
    this.deck.checkCollision.down = this.deck.checkCollision.left = this.deck.checkCollision.right = false;
    this.collider = scene.physics.add.collider(player, this.shelf);
    this.draw();
  }

  get inRoom(): boolean { return this.state !== undefined; }
  get hasResponded(): boolean { return this.awarded; }

  canInteract(): boolean {
    const body = this.player.body as Body | null;
    if (!body?.enable || !(body.blocked.down || body.touching.down) || Math.abs(body.bottom - this.site.floor) > 6) return false;
    const dx = body.center.x - this.site.x;
    return Math.abs(dx - 25) < 27 || (!!this.state && Math.abs(dx - 278) < 23);
  }

  update(delta: number, down: boolean) {
    const body = this.player.body as Body | null;
    if (!body?.enable) return;
    const pressed = down && !this.down;
    this.down = down;
    if (pressed && this.canInteract()) {
      if (this.state) return this.leave();
      this.state = startMiddleRoom(this.room.kind);
      this.note(0);
    }
    if (!this.state) return;
    const x = body.center.x - this.site.x;
    const feet = this.site.floor - body.bottom;
    if (x < -6 || x > this.site.width + 6 || feet < -10 || feet > 265) return this.leave();
    const before = this.state;
    const next = this.state = stepMiddleRoom(before, {
      x, feet, height: body.height, grounded: body.blocked.down || body.touching.down,
    }, delta);
    this.deck.enable = deckReady(next);
    if (next.phase !== before.phase || next.marks !== before.marks) {
      this.note(next.phase === 'done' ? 3 : next.phase === 'crossing' ? next.marks + 1 : 0);
      if (!this.awarded && next.phase === 'done') {
        this.awarded = true;
        this.reward();
      }
    }
    this.draw();
  }

  leave() {
    this.deck.enable = false;
    this.state = undefined;
    this.draw();
  }

  destroy() {
    this.collider.destroy();
    this.shelf.destroy();
    this.art.destroy();
    this.label.destroy();
  }

  private draw() {
    const g = this.art.clear();
    const { x, floor } = this.site;
    const s = this.state;
    const { kind, title } = this.room;
    const color = kind === 'train' ? red : kind === 'basalt' ? teal : sun;
    if (s) g.fillStyle(ink, .73).fillRoundedRect(0, -235, this.site.width, 234, 17);
    for (const door of s ? [25, 278] : [25]) {
      g.fillStyle(ink, .9).fillRoundedRect(door - 19, -56, 38, 56, 12)
        .lineStyle(3, color).strokeRoundedRect(door - 19, -56, 38, 56, 12)
        .lineBetween(door, -43, door, -21).lineBetween(door - 8, -29, door, -21).lineBetween(door + 8, -29, door, -21);
    }
    if (!s) {
      this.label.setPosition(x + 25, floor - 66).setText(`↓ ${title}${this.awarded ? ' ✓' : ''}`);
      return;
    }
    const prompt = kind === 'train' ? 'Unter dem Kran warten' : kind === 'basalt'
      ? 'Auf das blaue Ventil treten' : 'Durch die Uhr springen';
    const action = kind === 'train' ? 'Beide Teile auf dem Band einsammeln' : 'Oben von links nach rechts laufen';
    const done = s.phase === 'done';
    this.label.setPosition(x + 150, floor - 197).setText(done ? `${title} ✓ · Zurück durch die Tür` :
      s.phase === 'waiting' ? prompt : action);
    const built = s.phase === 'building' ? s.elapsed / assemblyTime : deckReady(s) ? 1 : 0;
    for (let i = 0; i < 8; i++) {
      const px = deckLeft + 26 * i;
      const lift = Math.max(0, Math.min(1, built * 8 - i));
      const y = -deckHeight + (1 - lift) * 55;
      if (kind === 'arch' && lift > 0) {
        const height = 68 - 15 * Math.min(i, 7 - i);
        g.fillStyle(0xd59d77, .35 + .5 * lift).fillRoundedRect(px + 1, y + 11, 24, height * lift, 3);
      }
      g.fillStyle(kind === 'basalt' && lift < 1 ? red : color, .36 + .64 * lift)
        .fillRoundedRect(px, y, 25, 14, 3);
      if (kind === 'train') {
        const angle = s.elapsed / 110;
        g.fillStyle(ink).fillCircle(px + 12, y + 7, 5)
          .fillStyle(sun).fillCircle(px + 12 + Math.cos(angle) * 3, y + 7 + Math.sin(angle) * 3, 1.5);
      }
    }
    if (kind === 'train') {
      const hook = -175 + (s.phase === 'waiting' ? s.elapsed / loadTime : 1) * 64;
      g.lineStyle(3, sun).lineBetween(27, -187, 27, hook).lineBetween(14, hook, 40, hook);
      const cx = done ? 63 + (s.elapsed / 12) % 165 : 62;
      g.fillStyle(red).fillRoundedRect(cx - 16, -100, 34, 11, 3)
        .fillStyle(sun).fillCircle(cx - 10, -89, 5).fillCircle(cx + 10, -89, 5);
      if (s.marks > 0) g.fillStyle(teal).fillRect(cx - 15, -116, 15, 16);
      if (s.marks > 1) g.fillStyle(ink).fillRect(cx + 7, -111, 7, 11).fillStyle(0xffffff, .7).fillCircle(cx + 10, -120, 6);
    } else if (kind === 'basalt') {
      g.fillStyle(teal).fillRoundedRect(54, -10, 44, 10, 4);
      if (s.phase === 'building') {
        for (let i = 0; i < 17; i++) {
          const t = i / 16;
          g.fillCircle(76 + 169 * t * built, -15 - 72 * t - 250 * t * (1 - t), 4);
        }
      }
      if (s.phase === 'crossing') g.fillStyle(s.elapsed > coolingTime - 1000 ? red : teal)
        .fillRoundedRect(52, -177, 208 * (1 - s.elapsed / coolingTime), 6, 3);
    } else {
      const angle = s.elapsed / (s.phase === 'building' ? -60 : 650);
      g.fillStyle(sun).fillCircle(64, -134, 18).lineStyle(3, ink)
        .lineBetween(64, -134, 64 + Math.sin(angle) * 12, -134 - Math.cos(angle) * 12)
        .lineBetween(64, -134, 57, -134);
    }
    if (s.phase === 'crossing') middleTargets(s).forEach((cx, i) => {
      g.fillStyle(i < s.marks ? teal : sun, i > s.marks ? .48 : 1);
      if (kind === 'train') {
        if (i === 0) g.fillRect(cx - 7, -114, 15, 16);
        else g.fillRect(cx - 4, -114, 8, 16).fillRect(cx - 7, -117, 14, 4);
      } else g.fillCircle(cx, -94, i === s.marks ? 8 : 5);
    });
  }
}
