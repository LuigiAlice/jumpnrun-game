import type Phaser from 'phaser';
import type { LevelData } from '../data/levels';
import { findFormPocket, type FormPocket } from './TemporaryFormRules';
import type { ChamberInput } from './PearlChamber';

export type LateRoomKind = 'planet' | 'echo' | 'turn';
export const LATE_ROOM_LEVELS: Readonly<Record<number, LateRoomKind>> = {
  80: 'planet', 87: 'echo', 88: 'turn',
};
const dtSeconds = (delta: number) => Math.min(50, Math.max(0, delta)) / 1000;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const direction = (input: ChamberInput) => Number(input.right) - Number(input.left);
const TAU = Math.PI * 2;

export interface PlanetState {
  angle: number; radius: number; radialSpeed: number; lap: number;
  grounded: boolean; jumpHeld: boolean; complete: boolean;
}
export const initialPlanet = (): PlanetState => ({
  angle: Math.PI / 2, radius: 68, radialSpeed: 0, lap: 0, grounded: true, jumpHeld: false, complete: false,
});

/** Gravity always points towards the centre of the planet. */
export function advancePlanet(s: PlanetState, input: ChamberInput, delta: number): PlanetState {
  if (s.complete) return s;
  const dt = dtSeconds(delta);
  let speed = input.jump && !s.jumpHeld && s.grounded ? 270 : s.radialSpeed;
  speed -= 900 * dt;
  let radius = s.radius + speed * dt;
  const grounded = radius <= 68 && speed <= 0;
  if (grounded) { radius = 68; speed = 0; }
  const arc = direction(input) * 190 / radius * dt;
  const angle = s.angle - arc;
  const lap = s.lap + arc;
  const fromStart = Math.atan2(Math.sin(angle - Math.PI / 2), Math.cos(angle - Math.PI / 2));
  return { angle, radius, radialSpeed: speed, lap, grounded, jumpHeld: input.jump,
    complete: Math.abs(lap) >= TAU && Math.abs(fromStart) < 0.22 && grounded };
}

interface FlatState {
  x: number; feet: number; vy: number; grounded: boolean; jumpHeld: boolean;
}
const ECHO_SHELVES = [{ left: 0, right: 640, y: 240 }, { left: 250, right: 325, y: 203 },
  { left: 350, right: 425, y: 185 }] as const;
function moveFlat(s: FlatState, input: ChamberInput, dt: number): FlatState {
  const x = clamp(s.x + direction(input) * 200 * dt, 12, 628);
  let vy = input.jump && !s.jumpHeld && s.grounded ? -440 : s.vy;
  vy += 1150 * dt;
  let feet = s.feet + vy * dt;
  let grounded = false;
  if (vy >= 0) {
    const shelf = ECHO_SHELVES.filter(p => x + 9 > p.left && x - 9 < p.right &&
      s.feet <= p.y && feet >= p.y).sort((a, b) => a.y - b.y)[0];
    if (shelf) { feet = shelf.y; vy = 0; grounded = true; }
  }
  return { x, feet, vy, grounded, jumpHeld: input.jump };
}
interface EchoFrame { t: number; x: number; feet: number }
export interface EchoState extends FlatState {
  phase: 'arm' | 'record' | 'return' | 'playback' | 'done';
  hold: number; time: number; frames: EchoFrame[]; echoX: number; echoFeet: number; complete: boolean;
}
export const initialEcho = (): EchoState => ({
  x: 45, feet: 240, vy: 0, grounded: true, jumpHeld: false, phase: 'arm', hold: 0, time: 0,
  frames: [], echoX: 0, echoFeet: 240, complete: false,
});
const SWITCH_A = 145, SWITCH_B = 485;
function onSwitch(s: FlatState, x: number): boolean {
  return s.grounded && Math.abs(s.feet - 240) < 3 && Math.abs(s.x - x) < 24;
}
function sampleEcho(frames: EchoFrame[], t: number): EchoFrame {
  let lo = 0, hi = frames.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (frames[mid].t < t) lo = mid + 1; else hi = mid;
  }
  if (!lo) return frames[0];
  const a = frames[lo - 1], b = frames[lo];
  const u = clamp((t - a.t) / Math.max(1, b.t - a.t), 0, 1);
  return { t, x: a.x + (b.x - a.x) * u, feet: a.feet + (b.feet - a.feet) * u };
}

/** Record the real route A→B, return to A, then hold A while the echo holds B. */
export function advanceEcho(s: EchoState, input: ChamberInput, delta: number): EchoState {
  if (s.complete) return s;
  const dt = dtSeconds(delta), ms = dt * 1000;
  const n = { ...s, ...moveFlat(s, input, dt) };
  switch (s.phase) {
    case 'arm':
      n.hold = onSwitch(n, SWITCH_A) ? s.hold + ms : 0;
      if (n.hold >= 350) {
        n.phase = 'record'; n.hold = 0; n.time = 0;
        n.frames = [{ t: 0, x: n.x, feet: n.feet }];
      }
      break;
    case 'record':
      n.time = s.time + ms;
      n.frames = [...s.frames, { t: n.time, x: n.x, feet: n.feet }];
      n.hold = onSwitch(n, SWITCH_B) ? s.hold + ms : 0;
      if (n.hold >= 650) { n.phase = 'return'; n.hold = 0; n.time = 0; }
      else if (n.time > 20000 || n.x < 70) {
        n.phase = 'arm'; n.hold = 0; n.time = 0; n.frames = [];
      }
      break;
    case 'return':
      n.hold = onSwitch(n, SWITCH_A) ? s.hold + ms : 0;
      if (n.hold >= 350 && s.frames.length > 1) {
        n.phase = 'playback'; n.time = 0; n.hold = 0;
        n.echoX = s.frames[0].x; n.echoFeet = s.frames[0].feet;
      }
      break;
    case 'playback': {
      n.time = s.time + ms;
      const frame = sampleEcho(s.frames, n.time);
      n.echoX = frame.x; n.echoFeet = frame.feet;
      const duration = s.frames[s.frames.length - 1].t;
      if (n.time >= duration) {
        if (onSwitch(n, SWITCH_A) && Math.abs(frame.x - SWITCH_B) < 24) {
          n.phase = 'done'; n.complete = true;
        } else { n.phase = 'return'; n.hold = 0; n.time = 0; }
      }
      break;
    }
  }
  return n;
}

const GRAVITY = [{ x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }, { x: 1, y: 0 }] as const;
export const TURN_SWITCHES = [
  { x: 530, y: 236 }, { x: 46, y: 80 }, { x: 530, y: 52 }, { x: 594, y: 215 },
] as const;
export interface TurnState {
  x: number; y: number; normalSpeed: number; rotation: number;
  grounded: boolean; jumpHeld: boolean; complete: boolean;
}
export const initialTurn = (): TurnState => ({
  x: 65, y: 236, normalSpeed: 0, rotation: 0, grounded: true, jumpHeld: false, complete: false,
});

/** Gravity rotates a quarter turn at each switch. Left/right follow the new floor. */
export function advanceTurn(s: TurnState, input: ChamberInput, delta: number): TurnState {
  if (s.complete) return s;
  const dt = dtSeconds(delta), g = GRAVITY[s.rotation];
  let speed = input.jump && !s.jumpHeld && s.grounded ? -385 : s.normalSpeed;
  speed += 1050 * dt;
  let x = s.x + (g.y * direction(input) * 185 + g.x * speed) * dt;
  let y = s.y + (-g.x * direction(input) * 185 + g.y * speed) * dt;
  x = clamp(x, 46, 594); y = clamp(y, 52, 236);
  const grounded = speed >= 0 && ((g.x < 0 && x === 46) || (g.x > 0 && x === 594) ||
    (g.y < 0 && y === 52) || (g.y > 0 && y === 236));
  if (grounded) speed = 0;
  // Stop outward normal velocity on the opposite wall after a jump.
  if (speed < 0 && ((g.x < 0 && x === 594) || (g.x > 0 && x === 46) ||
      (g.y < 0 && y === 236) || (g.y > 0 && y === 52))) speed = 0;
  const target = TURN_SWITCHES[s.rotation];
  const triggered = grounded && Math.hypot(x - target.x, y - target.y) < 29;
  const complete = triggered && s.rotation === 3;
  const rotation = triggered && !complete ? s.rotation + 1 : s.rotation;
  return { x, y, normalSpeed: triggered ? 0 : speed, rotation,
    grounded: triggered && !complete ? false : grounded, jumpHeld: input.jump, complete };
}

const ROOM_NAMES: Record<LateRoomKind, string> = {
  planet: 'Kleinplanet', echo: 'Echohebel', turn: 'Drehzimmer',
};
const ROOM_COLOURS: Record<LateRoomKind, [number, number, number]> = {
  planet: [0x202447, 0x485c87, 0xb9c9ff],
  echo: [0x233d48, 0x477579, 0xb2eee1],
  turn: [0x412f52, 0x775b81, 0xf0c6a9],
};

function hero(g: Phaser.GameObjects.Graphics, x: number, y: number, downX: number, downY: number, echo = false) {
  const point = (a: number, b: number) => [x + a * downY + b * downX, y - a * downX + b * downY] as const;
  const circle = (a: number, b: number, r: number, colour: number, alpha = 1) => {
    const [px, py] = point(a, b); g.fillStyle(colour, alpha).fillCircle(px, py, r);
  };
  const line = (a: number, b: number, c: number, d: number, colour: number) => {
    const p = point(a, b), q = point(c, d);
    g.lineStyle(3, colour, echo ? 0.6 : 1).lineBetween(p[0], p[1], q[0], q[1]);
  };
  const alpha = echo ? 0.48 : 1;
  circle(-5, 9, 4, 0x655079, alpha); circle(5, 9, 4, 0x655079, alpha);
  circle(0, 0, 8, echo ? 0x8ddbef : 0xec8d6d, alpha);
  circle(0, -9, 7, echo ? 0xc3f3ff : 0xffc997, alpha);
  line(-7, -15, 7, -15, echo ? 0x9be5ff : 0xd86992);
  circle(-3, -9, 1.4, 0x54445f, alpha); circle(3, -9, 1.4, 0x54445f, alpha);
}

/** Optional rooms use a safe world entrance and leave the main route untouched. */
export class GardenLateSetpieces {
  static create(scene: Phaser.Scene, player: Phaser.Physics.Arcade.Sprite, level: LevelData,
    notify: (text: string) => void = () => {}): GardenLateSetpieces | undefined {
    const kind = LATE_ROOM_LEVELS[level.id];
    const pocket = kind && findFormPocket(level);
    return kind && pocket ? new GardenLateSetpieces(scene, player, kind, pocket, notify) : undefined;
  }

  private readonly sign: Phaser.GameObjects.Text;
  private readonly entrance: Phaser.GameObjects.Graphics;
  private background?: Phaser.GameObjects.Graphics;
  private roomArt?: Phaser.GameObjects.Graphics;
  private title?: Phaser.GameObjects.Text;
  private hint?: Phaser.GameObjects.Text;
  private closeButton?: Phaser.GameObjects.Text;
  private room = false;
  private down = false;
  private time = 0;
  private planet = initialPlanet();
  private echo = initialEcho();
  private turn = initialTurn();
  private displayTurn = 0;
  private turnStart = 0;
  private wasTimePaused = false;
  private wasPhysicsPaused = false;
  private finished = false;
  private destroyed = false;

  private constructor(private readonly scene: Phaser.Scene, private readonly player: Phaser.Physics.Arcade.Sprite,
    private readonly kind: LateRoomKind, private readonly pocket: FormPocket,
    private readonly notify: (text: string) => void) {
    this.entrance = scene.add.graphics().setDepth(6);
    this.sign = scene.add.text(0, 0, `↓ ${ROOM_NAMES[kind]}`, {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '17px', color: '#fff1c6',
      backgroundColor: '#4d4268', padding: { x: 7, y: 3 },
    }).setOrigin(0.5, 1).setDepth(12).setVisible(false);
    this.drawEntrance();
  }

  get inRoom(): boolean { return this.room; }

  canInteract(): boolean {
    if (this.room) return true;
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    return !!body?.enable && (body.blocked.down || body.touching.down) &&
      Math.abs(body.center.x - this.pocket.x - 26) < 44 && Math.abs(body.bottom - this.pocket.floor) < 6;
  }

  /** Edge triggered. Down at the doorway enters, Down in the room exits. */
  interact(down: boolean): boolean {
    const pressed = down && !this.down;
    this.down = down;
    if (!pressed || !this.canInteract()) return false;
    if (this.room) this.leave(false); else this.enter();
    return true;
  }

  /** Call before normal movement. True means the room owns this frame. */
  update(delta: number, input: ChamberInput): boolean {
    if (this.destroyed) return false;
    if (!this.room) {
      const body = this.player.body as Phaser.Physics.Arcade.Body | null;
      this.sign.setVisible(!!body && Math.abs(body.center.x - this.pocket.x - 26) < 180 &&
        Math.abs(body.center.y - this.pocket.floor) < 100);
      return false;
    }
    if (input.cancel) { this.leave(false); return true; }
    this.time += Math.max(0, delta);
    if (this.kind === 'planet') this.planet = advancePlanet(this.planet, input, delta);
    else if (this.kind === 'echo') this.echo = advanceEcho(this.echo, input, delta);
    else {
      const oldRotation = this.turn.rotation;
      this.turn = advanceTurn(this.turn, input, delta);
      if (this.turn.rotation !== oldRotation) {
        this.displayTurn = oldRotation;
        this.turnStart = this.time;
      }
    }
    const complete = this.kind === 'planet' ? this.planet.complete :
      this.kind === 'echo' ? this.echo.complete : this.turn.complete;
    if (complete) { this.leave(true); return true; }
    this.drawRoom();
    return true;
  }

  private drawEntrance() {
    const { x, floor } = this.pocket;
    const px = x + 26;
    this.entrance.clear().fillStyle(0x302a50, 0.8).fillRoundedRect(px - 22, floor - 58, 44, 58, 17)
      .lineStyle(4, 0xd7b5ee).strokeRoundedRect(px - 22, floor - 58, 44, 58, 17);
    this.entrance.fillStyle(0xf5d397).fillCircle(px, floor - 32, 8);
    this.entrance.lineStyle(2, 0xffffff, 0.8).lineBetween(px - 8, floor - 5, px + 8, floor - 5);
    this.sign.setPosition(px, floor - 67);
  }

  private enter() {
    this.room = true; this.time = 0;
    this.planet = initialPlanet(); this.echo = initialEcho(); this.turn = initialTurn();
    this.displayTurn = 0; this.turnStart = 0;
    this.wasTimePaused = this.scene.time.paused;
    this.wasPhysicsPaused = this.scene.physics.world.isPaused;
    this.scene.time.paused = true;
    this.scene.physics.pause();
    this.sign.setVisible(false);
    const { width, height } = this.scene.scale;
    const scale = Math.min((width - 32) / 640, (height - 110) / 300, 1.65);
    const ox = (width - 640 * scale) / 2, oy = (height - 300 * scale) / 2 + 20;
    this.background = this.scene.add.graphics().setScrollFactor(0).setDepth(2500)
      .fillStyle(0x11182c, 0.95).fillRect(0, 0, width, height);
    this.roomArt = this.scene.add.graphics().setPosition(ox, oy).setScale(scale).setScrollFactor(0).setDepth(2501);
    this.title = this.scene.add.text(width / 2, oy - 16, ROOM_NAMES[this.kind], {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: Math.max(18, 22 * scale), color: '#fff0bd', fontStyle: 'bold',
    }).setOrigin(0.5, 1).setScrollFactor(0).setDepth(2502);
    this.hint = this.scene.add.text(width / 2, oy + 285 * scale, '', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: Math.max(13, 15 * scale), color: '#e5f5ff',
      align: 'center',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(2502);
    this.closeButton = this.scene.add.text(ox + 640 * scale, oy - 16, 'Escape · Zurück', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: Math.max(14, 16 * scale), color: '#fff0bd',
      backgroundColor: '#514467', padding: { x: 8, y: 4 },
    }).setOrigin(1, 1).setScrollFactor(0).setDepth(2503).setInteractive({ useHandCursor: true });
    this.closeButton.on('pointerdown', () => this.leave(false));
    this.drawRoom();
  }

  private drawRoom() {
    const g = this.roomArt;
    if (!g) return;
    const [sky, rim, shine] = ROOM_COLOURS[this.kind];
    g.clear().fillStyle(sky).fillRoundedRect(0, 0, 640, 262, 14)
      .lineStyle(3, shine, 0.8).strokeRoundedRect(0, 0, 640, 262, 14);
    for (let i = 0; i < 27; i++) {
      const x = 14 + (i * 83) % 612, y = 12 + (i * 49) % 231;
      g.fillStyle(shine, 0.3 + 0.15 * Math.sin(this.time / 600 + i)).fillCircle(x, y, i % 3 + 1);
    }
    if (this.kind === 'planet') {
      const cx = 320, cy = 132;
      g.lineStyle(2, shine, 0.45).strokeCircle(cx, cy, 69).strokeCircle(cx, cy, 116);
      g.fillStyle(0x796f9a).fillCircle(cx, cy, 60).fillStyle(0x9c98bd).fillCircle(cx - 8, cy - 7, 48);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05, x = cx + Math.cos(a) * 35, y = cy + Math.sin(a) * 35;
        g.fillStyle(0x655c8b, 0.8).fillEllipse(x, y, 13 + i * 2, 8 + i);
      }
      for (let i = 0; i < 20; i++) {
        const a = Math.PI / 2 - i * TAU / 20;
        const lit = i / 20 < Math.abs(this.planet.lap) / TAU;
        g.fillStyle(lit ? 0xffdf8d : 0x69769c).fillCircle(cx + Math.cos(a) * 78, cy + Math.sin(a) * 78, 3.2);
      }
      const s = this.planet, nx = Math.cos(s.angle), ny = Math.sin(s.angle);
      hero(g, cx + nx * s.radius, cy + ny * s.radius, -nx, -ny);
      this.hint?.setText(`Umrundung ${Math.min(100, Math.floor(Math.abs(s.lap) / TAU * 100))} % · ← / → laufen · ↓ oder Escape verlässt`);
    } else if (this.kind === 'echo') {
      g.fillStyle(rim).fillRoundedRect(0, 240, 640, 15, 5);
      for (const shelf of ECHO_SHELVES.slice(1))
        g.fillStyle(rim).fillRoundedRect(shelf.left, shelf.y, shelf.right - shelf.left, 10, 4);
      for (const [x, colour, active] of [
        [SWITCH_A, 0x88dfaf, this.echo.phase === 'playback' || this.echo.phase === 'done'],
        [SWITCH_B, 0x87cbf5, this.echo.phase === 'return' || this.echo.phase === 'playback'],
      ] as const) {
        g.fillStyle(active ? colour : rim).fillRoundedRect(x - 24, 232, 48, 8, 3)
          .lineStyle(2, colour).strokeRoundedRect(x - 24, 232, 48, 8, 3);
      }
      if (this.echo.phase === 'playback') hero(g, this.echo.echoX, this.echo.echoFeet - 13, 0, 1, true);
      hero(g, this.echo.x, this.echo.feet - 13, 0, 1);
      const hints = {
        arm: 'Am linken Hebel kurz stehen bleiben',
        record: 'Zum rechten Hebel laufen und dort warten',
        return: 'Zum linken Hebel zurückkehren',
        playback: 'Am linken Hebel bleiben · Dein Echo erreicht den rechten',
        done: 'Beide Hebel sind aktiv',
      };
      this.hint?.setText(hints[this.echo.phase]);
    } else {
      g.fillStyle(rim).fillRoundedRect(32, 38, 576, 214, 8)
        .fillStyle(sky).fillRoundedRect(42, 48, 556, 194, 4);
      for (let i = 0; i < TURN_SWITCHES.length; i++) {
        const p = TURN_SWITCHES[i];
        g.lineStyle(i === this.turn.rotation ? 4 : 2, i <= this.turn.rotation ? 0xffd98e : rim)
          .strokeCircle(p.x, p.y, i === this.turn.rotation ? 12 : 7);
      }
      const grav = GRAVITY[this.turn.rotation];
      hero(g, this.turn.x, this.turn.y, grav.x, grav.y);
      const walls = [[42, 242, 598, 242], [42, 48, 42, 242],
        [42, 48, 598, 48], [598, 48, 598, 242]];
      const wall = walls[this.turn.rotation];
      g.lineStyle(5, 0xffd98e).lineBetween(wall[0], wall[1], wall[2], wall[3]);
      // The compass turns toward the new floor after each switch.
      const ease = Math.min(1, (this.time - this.turnStart) / 320);
      const rotation = this.displayTurn + (this.turn.rotation - this.displayTurn) * (1 - (1 - ease) ** 3);
      const angle = Math.PI / 2 + rotation * Math.PI / 2;
      const dx = Math.cos(angle), dy = Math.sin(angle), ax = 320, ay = 142;
      g.lineStyle(2, shine, 0.5).strokeCircle(ax, ay, 25);
      g.lineStyle(4, shine).lineBetween(ax - dx * 15, ay - dy * 15, ax + dx * 19, ay + dy * 19);
      g.fillStyle(shine).fillCircle(ax + dx * 19, ay + dy * 19, 5);
      this.hint?.setText(`Schalter ${this.turn.rotation + 1}/4 · ← / → laufen auf der neuen Wand · Sprung`);
    }
  }

  private leave(complete: boolean) {
    if (!this.room) return;
    this.room = false;
    this.scene.time.paused = this.wasTimePaused;
    if (!this.wasPhysicsPaused) this.scene.physics.resume();
    this.background?.destroy(); this.background = undefined;
    this.roomArt?.destroy(); this.roomArt = undefined;
    this.title?.destroy(); this.title = undefined;
    this.hint?.destroy(); this.hint = undefined;
    this.closeButton?.destroy(); this.closeButton = undefined;
    if (complete && !this.finished) {
      this.finished = true;
      this.notify(`${ROOM_NAMES[this.kind]} geschafft!`);
    }
  }

  leaveRoom(): void { this.leave(false); }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.leave(false);
    this.sign.destroy(); this.entrance.destroy();
  }
}
