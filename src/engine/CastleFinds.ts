import type Phaser from 'phaser';

type Player = Phaser.Physics.Arcade.Sprite;
type Graphics = Phaser.GameObjects.Graphics;

export const CASTLE_BOWLING = {
  left: 9400, right: 9750, top: 580, shellStart: 9440, pins: [9630, 9670, 9710],
} as const;
export const CASTLE_BLOOM = { x: 6000, floor: 800, radius: 38, pause: 600, beat: 240 } as const;

/** Sweep the shell between physics frames so fast shells cannot skip a pin. */
export function crossedCastlePins(from: number, to: number): number[] {
  if (to <= from) return [];
  return CASTLE_BOWLING.pins.flatMap((x, i) => from <= x + 12 && to >= x - 12 ? [i] : []);
}

/** Returns the notes newly played this frame. Once started, the phrase plays on game time. */
export function advanceCastleBloom(
  state: { held: number; playing: boolean; elapsed: number; notes: number },
  delta: number, eligible: boolean,
) {
  const dt = Math.max(0, delta);
  let { held, playing, elapsed, notes } = state;
  if (!playing && notes === 0) {
    held = eligible ? held + dt : 0;
    if (held >= CASTLE_BLOOM.pause) { playing = true; elapsed = 0; }
  } else if (playing) elapsed += dt;
  const played: number[] = [];
  while (playing && notes < 4 && elapsed >= notes * CASTLE_BLOOM.beat) played.push(notes++);
  if (notes === 4) playing = false;
  return { held, playing, elapsed, notes, played };
}

/** A separate one-way gallery keeps the bowling game off the main route. */
export class CastleShellBowling {
  private readonly art: Graphics;
  private readonly deck: Phaser.GameObjects.Zone;
  private readonly shell: Player;
  private readonly deckCollider: Phaser.Physics.Arcade.Collider;
  private readonly kickOverlap: Phaser.Physics.Arcade.Collider;
  private readonly knocked = [-1, -1, -1];
  private lastX = CASTLE_BOWLING.shellStart as number;
  private elapsed = 0;
  private finished = false;
  private kicked = false;
  private visible = false;
  private destroyed = false;

  constructor(scene: Phaser.Scene, private readonly player: Player,
    private readonly note: (step: number) => void, private readonly reward: () => void) {
    const { left, right, top, shellStart } = CASTLE_BOWLING;
    this.art = scene.add.graphics().setDepth(-1);
    this.deck = scene.add.zone((left + right) / 2, top + 6, right - left, 12);
    scene.physics.add.existing(this.deck, true);
    const deckBody = this.deck.body as Phaser.Physics.Arcade.StaticBody;
    deckBody.checkCollision.left = deckBody.checkCollision.right = deckBody.checkCollision.down = false;
    this.deckCollider = scene.physics.add.collider(player, this.deck);
    this.shell = scene.physics.add.sprite(shellStart, top - 17, 'snail_shell');
    const body = this.shell.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false).setSize(28, 16, false).setOffset(2, 18);
    body.reset(shellStart, top - 17);
    this.kickOverlap = scene.physics.add.overlap(player, this.shell, () => {
      if (body.velocity.x !== 0 || !this.player.body?.enable) return;
      const vx = (this.player.body as Phaser.Physics.Arcade.Body).velocity.x;
      const side = Math.sign(this.player.x - this.shell.x);
      if (Math.abs(vx) < 30 || side === 0 || Math.sign(vx) !== -side) return;
      this.lastX = this.shell.x;
      this.kicked = true;
      this.shell.setVelocityX(-side * 400);
      this.note(0);
    });
  }

  get hasResponded(): boolean { return this.kicked; }

  update(delta: number): void {
    if (this.destroyed || !this.shell.body?.enable) return;
    const dt = Math.max(0, delta);
    this.elapsed += dt;
    const { left, right, top, shellStart } = CASTLE_BOWLING;
    const body = this.shell.body as Phaser.Physics.Arcade.Body;
    const x = this.shell.x;
    if (body.velocity.x > 0) {
      for (const i of crossedCastlePins(this.lastX, x)) {
        if (this.knocked[i] >= 0) continue;
        this.knocked[i] = this.elapsed;
        this.note((i + 1) % 4);
      }
      if (!this.finished && this.knocked.every(t => t >= 0)) {
        this.finished = true;
        this.reward();
      }
    }
    this.lastX = x;
    if (x < left - 12 || x > right + 12) {
      body.reset(shellStart, top - 17);
      this.shell.setVelocity(0, 0);
      this.lastX = shellStart;
    }
    if (Math.abs(this.player.x - (left + right) / 2) > 750) {
      if (this.visible) this.art.clear();
      this.visible = false;
      return;
    }
    this.visible = true;
    this.art.clear();
    const g = this.art;
    g.fillStyle(0x584455).fillRoundedRect(left, top, right - left, 12, 4)
      .fillStyle(0xb78a58).fillRoundedRect(left + 3, top, right - left - 6, 6, 3)
      .lineStyle(2, 0xffdc92).lineBetween(left + 8, top + 2, right - 8, top + 2);
    // Arrow from the shell to the pins marks the direction of play.
    g.lineStyle(2, 0xe7bd79, 0.8).lineBetween(9500, top - 3, 9570, top - 3)
      .lineBetween(9562, top - 8, 9570, top - 3).lineBetween(9562, top + 2, 9570, top - 3);
    CASTLE_BOWLING.pins.forEach((px, i) => {
      const age = this.knocked[i] < 0 ? 0 : Math.min(1, (this.elapsed - this.knocked[i]) / 380);
      drawCastlePin(g, px, top, age * Math.PI / 2);
    });
    if (body.velocity.x !== 0) {
      for (let i = 1; i <= 3; i++)
        g.lineStyle(2, 0xffdc92, 0.7 - i * 0.14).lineBetween(this.shell.x - i * 10, top - 8,
          this.shell.x - i * 10 - 5, top - 8);
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.deckCollider.world) this.deckCollider.destroy();
    if (this.kickOverlap.world) this.kickOverlap.destroy();
    this.shell.destroy();
    this.deck.destroy();
    this.art.destroy();
  }
}

function drawCastlePin(g: Graphics, x: number, floor: number, angle: number): void {
  const p = (dx: number, dy: number) => [
    x + dx * Math.cos(angle) - dy * Math.sin(angle),
    floor + dx * Math.sin(angle) + dy * Math.cos(angle),
  ] as const;
  const [bx, by] = p(0, -13), [hx, hy] = p(0, -27);
  const [lx, ly] = p(-6, -2), [rx, ry] = p(6, -2);
  const [nx, ny] = p(-3, -20), [mx, my] = p(3, -20);
  g.fillStyle(0xf6d9a1).fillTriangle(lx, ly, rx, ry, nx, ny).fillTriangle(rx, ry, nx, ny, mx, my)
    .fillCircle(bx, by, 5).fillCircle(hx, hy, 5);
  const [ax, ay] = p(-4, -20), [cx, cy] = p(4, -20);
  g.lineStyle(2, 0xa6575b).lineBetween(ax, ay, cx, cy);
}

/** The light and melody appear only after the arena's boss has been defeated. */
export class CastleBloomAftermath {
  private state = { held: 0, playing: false, elapsed: 0, notes: 0 };
  private visible = false;
  private destroyed = false;

  constructor(private readonly art: Graphics, private readonly player: Player,
    private readonly bossDefeated: () => boolean, private readonly note: (step: number) => void) {}

  get hasResponded(): boolean { return this.state.playing || this.state.notes > 0; }

  update(delta: number): void {
    if (this.destroyed) return;
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    const { x, floor, radius } = CASTLE_BLOOM;
    const show = !!body?.enable && this.bossDefeated() && Math.abs(body.center.x - x) < 800;
    if (!show || !body) {
      if (this.visible) this.art.clear();
      this.visible = false;
      // Leaving before the pause resets it. A started phrase continues on game time.
      if (this.state.playing) {
        const next = advanceCastleBloom(this.state, delta, false);
        next.played.forEach(this.note);
        this.state = next;
      } else if (!this.state.notes) this.state.held = 0;
      return;
    }
    const eligible = (body.blocked.down || body.touching.down) && Math.abs(body.bottom - floor) < 5 &&
      Math.abs(body.center.x - x) <= radius && Math.abs(body.velocity.x) < 30;
    const next = advanceCastleBloom(this.state, delta, eligible);
    next.played.forEach(this.note);
    this.state = next;
    this.visible = true;
    const g = this.art.clear();
    g.fillStyle(0xffdf8e, 0.13).fillTriangle(x - 100, floor - 200, x - 52, floor - 3, x + 55, floor - 3)
      .fillStyle(0xffe6aa, 0.48).fillEllipse(x, floor - 4, 94, 8)
      .lineStyle(2, 0xffe6aa, 0.6).strokeEllipse(x, floor - 4, 75, 6);
    if (this.state.held && !this.state.notes) {
      g.lineStyle(3, 0xffe6aa, 0.8).lineBetween(x - 18, floor - 12,
        x - 18 + 36 * Math.min(1, this.state.held / CASTLE_BLOOM.pause), floor - 12);
    }
    if (this.state.notes) {
      const height = 12 + this.state.notes * 10;
      g.lineStyle(4, 0x6da379).lineBetween(x, floor - 3, x, floor - height)
        .fillStyle(0x8bc68b).fillEllipse(x - 8, floor - height / 2, 15, 7);
      for (let i = 0; i < this.state.notes; i++) {
        const a = i * Math.PI / 2;
        g.fillStyle([0xff849f, 0xba9aff, 0xffb553, 0xffdf8e][i])
          .fillEllipse(x + Math.cos(a) * 10, floor - height + Math.sin(a) * 10, 15, 13);
      }
      g.fillStyle(0xffec9a).fillCircle(x, floor - height, 5);
    }
  }

  destroy(): void { this.destroyed = true; }
}
