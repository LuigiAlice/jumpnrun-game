import type Phaser from 'phaser';
import type { LevelData } from '../data/levels';

type Bounds = { left: number; right: number; top: number; bottom: number };
type Body = Phaser.Physics.Arcade.Body;
type Player = Phaser.Physics.Arcade.Sprite;

/** The dish at the end of the lower mast deck in 14-4. */
export const ANTENNA_SWEEP = {
  mastX: 4100,
  deckTop: 280,
  x: 4100,
  y: 248,
  radiusX: 166,
  radiusY: 29,
  thickness: 4,
} as const;

const GREETING_MS = [0, 280, 560, 840] as const;
const FLASH_MS = 1700;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Test the circumference of the projected ring against the player's body.
 * The middle of the ellipse stays empty. The small tolerance matches the stroke. */
export function touchesAntennaRing(bounds: Bounds): boolean {
  const ring = ANTENNA_SWEEP;
  const left = (bounds.left - ring.thickness - ring.x) / ring.radiusX;
  const right = (bounds.right + ring.thickness - ring.x) / ring.radiusX;
  const top = (bounds.top - ring.thickness - ring.y) / ring.radiusY;
  const bottom = (bounds.bottom + ring.thickness - ring.y) / ring.radiusY;
  const nearestX = left > 0 ? left : right < 0 ? right : 0;
  const nearestY = top > 0 ? top : bottom < 0 ? bottom : 0;
  const farthestX = Math.max(Math.abs(left), Math.abs(right));
  const farthestY = Math.max(Math.abs(top), Math.abs(bottom));
  return nearestX ** 2 + nearestY ** 2 <= 1 && farthestX ** 2 + farthestY ** 2 >= 1;
}

/** Sample the swept body so a low frame rate cannot skip the thin ring. */
export function sweepsAntennaRing(from: Bounds, to: Bounds): boolean {
  const distance = Math.max(Math.abs(to.left - from.left), Math.abs(to.right - from.right),
    Math.abs(to.top - from.top), Math.abs(to.bottom - from.bottom));
  const steps = Math.max(1, Math.ceil(distance / 5));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const point = (a: number, b: number) => a + (b - a) * t;
    if (touchesAntennaRing({
      left: point(from.left, to.left), right: point(from.right, to.right),
      top: point(from.top, to.top), bottom: point(from.bottom, to.bottom),
    })) return true;
  }
  return false;
}

function bodyBounds(body: Body): Bounds {
  return { left: body.left, right: body.right, top: body.top, bottom: body.bottom };
}

/** A falling brush against the real dish's outer ring answers with the meadow theme.
 * The ring is visual only, so the existing platforms and route remain unchanged. */
export class AntennaSweep {
  private readonly art: Phaser.GameObjects.Graphics;
  private elapsed = 0;
  private triggeredAt?: number;
  private nextNote = 0;
  private contactAngle = 0;
  private previous?: Bounds;
  private destroyed = false;

  static create(scene: Phaser.Scene, player: Player, level: Pick<LevelData, 'id'>,
    note: (step: number) => void, reward: () => void): AntennaSweep | undefined {
    if (level.id !== 82) return;
    return new AntennaSweep(scene, player, note, reward);
  }

  private constructor(scene: Phaser.Scene, private readonly player: Player,
    private readonly note: (step: number) => void, private readonly reward: () => void) {
    this.art = scene.add.graphics().setDepth(-4);
  }

  get received(): boolean { return this.triggeredAt !== undefined; }

  update(delta: number): void {
    if (this.destroyed) return;
    const dt = Number.isFinite(delta) ? Math.max(0, delta) : 0;
    this.elapsed += dt;
    const body = this.player.body as Body | null;
    if (!body?.enable) { this.previous = undefined; this.art.clear(); return; }
    const bounds = bodyBounds(body);
    if (!this.received && body.velocity.y > 50 && !body.blocked.down && !body.touching.down) {
      const previous = this.previous;
      const travel = previous ? Math.max(Math.abs(bounds.left - previous.left), Math.abs(bounds.top - previous.top)) : 0;
      // Scene restarts and teleports should never draw a sweep across the map.
      const touched = previous && travel <= Math.max(64, dt * 1.6 + 24)
        ? sweepsAntennaRing(previous, bounds)
        : touchesAntennaRing(bounds);
      if (touched) {
        this.triggeredAt = this.elapsed;
        this.contactAngle = Math.atan2((body.center.y - ANTENNA_SWEEP.y) / ANTENNA_SWEEP.radiusY,
          (body.center.x - ANTENNA_SWEEP.x) / ANTENNA_SWEEP.radiusX);
        this.reward();
      }
    }
    this.previous = bounds;
    if (this.triggeredAt !== undefined) {
      const age = this.elapsed - this.triggeredAt;
      while (this.nextNote < GREETING_MS.length && age >= GREETING_MS[this.nextNote]) {
        this.note(this.nextNote);
        this.nextNote++;
      }
    }
    this.draw(body.center.x);
  }

  private draw(playerX: number) {
    const g = this.art.clear(), ring = ANTENNA_SWEEP;
    if (Math.abs(playerX - ring.x) > 950) return;
    const age = this.triggeredAt === undefined ? Infinity : this.elapsed - this.triggeredAt;
    const flash = clamp(1 - age / FLASH_MS);
    const color = this.received ? 0x9fe5a9 : 0x8bc3d8;
    g.lineStyle(3, color, this.received ? 0.8 : 0.58)
      .strokeEllipse(ring.x, ring.y, ring.radiusX * 2, ring.radiusY * 2);
    // A small travelling highlight makes the receiver's sweep readable.
    const phase = this.elapsed / 850;
    for (let i = 0; i < 7; i++) {
      const a = phase + i * 0.035;
      g.fillStyle(0xd8f7f5, (i + 1) / 8).fillCircle(
        ring.x + Math.cos(a) * ring.radiusX, ring.y + Math.sin(a) * ring.radiusY, 2.5);
    }
    if (flash <= 0) return;
    const travel = (1 - flash) * Math.PI * 2;
    for (let i = -10; i <= 10; i++) {
      const a = this.contactAngle + travel + i * 0.025;
      g.fillStyle(0xffe6a3, flash * (1 - Math.abs(i) / 12)).fillCircle(
        ring.x + Math.cos(a) * ring.radiusX, ring.y + Math.sin(a) * ring.radiusY, 3.5);
    }
    for (let i = 0; i < 4; i++) {
      if (age < GREETING_MS[i]) continue;
      const noteAge = clamp((age - GREETING_MS[i]) / 820);
      if (noteAge >= 1) continue;
      const x = ring.mastX + (i - 1.5) * 17;
      const y = ring.y - 22 - noteAge * 45;
      g.fillStyle(0xffe5a0, 1 - noteAge).fillEllipse(x, y, 9, 6)
        .lineStyle(2, 0xffe5a0, 1 - noteAge).lineBetween(x + 4, y, x + 4, y - 13);
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.previous = undefined;
    this.art.destroy();
  }
}
