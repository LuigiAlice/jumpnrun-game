import type Phaser from 'phaser';
import { standsOnMovingPlatform } from './MoverSupport';

type LandmarkKind = 'coconut' | 'cage' | 'weight' | 'raft';

export interface MiddleLandmarkPose {
  kind: LandmarkKind;
  x: number;
  top: number;
  width: number;
  active: boolean;
}

/**
 * The fixed terrain remains the main route. These small, one-way surfaces
 * provide a second route through the lagoon, pit and lava lake.
 */
export function middleLandmarkPoses(
  levelId: number, elapsed: number, coconutAge: number,
): MiddleLandmarkPose[] {
  const poses: MiddleLandmarkPose[] = levelId === 45
    ? [{ kind: 'coconut', x: 2920, top: 351, width: 38, active: false }]
    : levelId === 52
      ? [{ kind: 'cage', x: 3920, top: 530, width: 72, active: true },
        { kind: 'weight', x: 4080, top: 530, width: 72, active: true }]
      : levelId === 56
        ? [{ kind: 'raft', x: 10000, top: 650, width: 78, active: true },
          { kind: 'raft', x: 10000, top: 674, width: 70, active: true }]
        : [];
  for (let i = 0; i < poses.length; i++) updateLandmarkPose(poses[i], levelId, i, elapsed, coconutAge);
  return poses;
}

/** Update an existing pose so active scenes can reuse their landing objects. */
function updateLandmarkPose(pose: MiddleLandmarkPose, levelId: number, index: number, elapsed: number, coconutAge: number): void {
  const t = Math.max(0, elapsed) / 1000;
  if (levelId === 45) {
    const fall = Math.max(0, Math.min(1, coconutAge / 820));
    const rebound = Math.max(0, Math.min(1, (coconutAge - 820) / 520));
    const top = coconutAge < 0 ? 351 : coconutAge < 820
      ? 351 + 160 * fall * fall
      : coconutAge < 1340
        ? 511 - 16 * Math.sin(Math.PI * rebound)
        : 511 + 2.2 * Math.sin((coconutAge - 1340) * 0.004);
    pose.top = top;
    // The visible shell supports the player throughout its fall and rebound.
    pose.active = true;
  }
  if (levelId === 52) {
    const offset = 60 * Math.cos(t * 0.85);
    pose.top = 530 + (index === 0 ? -offset : offset);
  }
  if (levelId === 56) {
    const offset = 80 * Math.sin(t * 0.75);
    pose.x = 10000 + (index === 0 ? offset : -offset);
    pose.top = (index === 0 ? 650 : 674) + (index === 0 ? 2 : -2) * Math.sin(t);
  }
}

interface Landing {
  zone: Phaser.GameObjects.Zone;
  body: Phaser.Physics.Arcade.StaticBody;
  collider: Phaser.Physics.Arcade.Collider;
  pose: MiddleLandmarkPose;
  riding: boolean;
}

/** Call update only during active play, with the same game-time delta as movers. */
export class MiddleMovingLandmarks {
  private readonly art: Phaser.GameObjects.Graphics;
  private readonly landings: Landing[];
  private readonly support = { left: 0, right: 0, top: 0 };
  private elapsed = 0;
  private coconutAge = -1;
  private destroyed = false;
  private visible = true;

  static create(
    scene: Phaser.Scene, levelId: number, player: Phaser.Physics.Arcade.Sprite,
    note: (step: number) => void = () => {},
  ): MiddleMovingLandmarks | undefined {
    if (![45, 52, 56].includes(levelId)) return undefined;
    return new MiddleMovingLandmarks(scene, levelId, player, note);
  }

  private constructor(
    scene: Phaser.Scene, private readonly levelId: number,
    private readonly player: Phaser.Physics.Arcade.Sprite,
    private readonly note: (step: number) => void,
  ) {
    // Behind the player and fixed terrain. The top edges remain unobscured.
    this.art = scene.add.graphics().setDepth(-1);
    this.landings = middleLandmarkPoses(levelId, 0, -1).map(pose => {
      const zone = scene.add.zone(pose.x, pose.top + 6, pose.width, 12);
      scene.physics.add.existing(zone, true);
      const body = zone.body as Phaser.Physics.Arcade.StaticBody;
      body.checkCollision.down = body.checkCollision.left = body.checkCollision.right = false;
      body.enable = pose.active;
      const collider = scene.physics.add.collider(player, zone);
      return { zone, body, collider, pose, riding: false };
    });
    this.draw();
  }

  update(delta: number): void {
    const playerBody = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (this.destroyed || !playerBody?.enable) return;
    const dt = Math.max(0, delta);
    this.elapsed += dt;
    if (this.levelId === 45) {
      if (this.coconutAge < 0 && Math.abs(playerBody.center.x - 2920) <= 560) {
        this.coconutAge = 0;
        this.note(0);
      } else if (this.coconutAge >= 0) {
        const before = this.coconutAge;
        this.coconutAge += dt;
        if (before < 820 && this.coconutAge >= 820) this.note(1);
      }
    }

    let carried = false;
    for (let i = 0; i < this.landings.length; i++) {
      const landing = this.landings[i];
      const pose = landing.pose;
      const oldX = pose.x, oldTop = pose.top;
      const support = this.support;
      support.left = oldX - pose.width / 2;
      support.right = oldX + pose.width / 2;
      support.top = oldTop;
      const grounded = playerBody.blocked.down || playerBody.touching.down;
      const riding = !carried && pose.active && standsOnMovingPlatform(playerBody, support, grounded, playerBody.velocity.y);
      if (riding && !landing.riding) this.note(i + 2);
      landing.riding = riding;
      updateLandmarkPose(pose, this.levelId, i, this.elapsed, this.coconutAge);
      const dx = pose.x - oldX;
      const dy = pose.top - oldTop;
      if (dx || dy) {
        landing.zone.setPosition(pose.x, pose.top + 6);
        // Static bodies must be removed and reinserted into Arcade's static tree.
        landing.body.updateFromGameObject();
      }
      landing.body.enable = pose.active;
      if (riding && (dx || dy)) {
        carried = true;
        // Preserve input velocity, especially a jump started on this frame.
        this.player.setPosition(this.player.x + dx, this.player.y + dy);
      }
    }

    const visible = Math.abs(playerBody.center.x - this.landings[0].pose.x) < 1100;
    if (visible) this.draw();
    else if (this.visible) this.art.clear();
    this.visible = visible;
  }

  private draw(): void {
    const g = this.art.clear();
    if (this.levelId === 45) {
      const { x, top } = this.landings[0].pose;
      // The palm leans over the gap between the two stretches of boardwalk.
      g.lineStyle(12, 0x8c6545).lineBetween(2990, 480, 2946, 327);
      g.lineStyle(7, 0xab8256).lineBetween(2987, 478, 2944, 327);
      g.lineStyle(5, 0x6f523a).lineBetween(2946, 327, x, 342);
      for (let i = 0; i < 5; i++) {
        const dir = i < 2 ? -1 : 1;
        const reach = 25 + (i % 3) * 13;
        g.lineStyle(6, i % 2 ? 0x6b9d51 : 0x41865c)
          .lineBetween(2946, 326, 2946 + dir * reach, 324 + (i % 3) * 7);
        g.lineStyle(3, 0x97ba63).lineBetween(2946, 324, 2946 + dir * reach, 322 + (i % 3) * 7);
      }
      g.fillStyle(0x795b36).fillEllipse(x, top + 10, 38, 20);
      g.fillStyle(0xb69758).fillEllipse(x - 3, top + 8, 29, 15);
      g.fillStyle(0x67452d).fillCircle(x + 5, top + 7, 2).fillCircle(x + 10, top + 10, 2);
      if (this.coconutAge >= 820) {
        g.lineStyle(3, 0xdbc38a).lineBetween(x - 15, top + 2, x + 15, top + 2);
        g.lineStyle(2, 0x9ce1d7, 0.85).strokeEllipse(x, 524, 51, 7);
      } else {
        g.lineStyle(2, 0x8d6641).lineBetween(x, 342, x, top + 1);
      }
      return;
    }
    if (this.levelId === 52) {
      g.lineStyle(7, 0x4d6374).lineBetween(3895, 405, 4105, 405);
      g.lineStyle(3, 0xa2b4bc).lineBetween(3895, 402, 4105, 402);
      g.lineStyle(2, 0x8597a3).lineBetween(3920, 411, 4080, 411);
      for (const { pose } of this.landings) {
        const { x, top, kind } = pose;
        g.lineStyle(3, 0x8b9da7).lineBetween(x, 412, x, top);
        g.fillStyle(0x485e70).fillCircle(x, 405, 11);
        g.lineStyle(3, 0xc3a77c).strokeCircle(x, 405, 8);
        g.fillStyle(kind === 'cage' ? 0x58788b : 0x826b57)
          .fillRoundedRect(x - 36, top, 72, 15, 4);
        g.fillStyle(0xe0b476).fillRoundedRect(x - 33, top, 66, 4, 2);
        for (let side = -1; side <= 1; side += 2) {
          g.lineStyle(4, 0x778d9b).lineBetween(x + side * 32, top + 2, x + side * 32, top - 31);
        }
        g.lineStyle(3, 0x778d9b).lineBetween(x - 32, top - 31, x + 32, top - 31);
        if (kind === 'weight') {
          g.fillStyle(0x647988).fillRoundedRect(x - 22, top + 14, 44, 13, 3);
          g.lineStyle(2, 0xb5a188).lineBetween(x - 15, top + 20, x + 15, top + 20);
        }
      }
      return;
    }
    // Draw the lower rock first where the rafts pass one another.
    for (let i = this.landings.length - 1; i >= 0; i--) {
      const { pose } = this.landings[i];
      const { x, top, width } = pose;
      const half = width / 2;
      const bottom = 742;
      g.fillStyle(0x473b3c)
        .fillTriangle(x - half, top + 8, x + half, top + 8, x + 10, bottom)
        .fillTriangle(x - half, top + 8, x + 10, bottom, x - half * 0.55, bottom - 10);
      g.fillStyle(0x735351).fillRoundedRect(x - half, top, width, 15, 5);
      g.fillStyle(0xa27860).fillRoundedRect(x - half + 3, top, width - 6, 5, 2);
      g.lineStyle(2, 0xe89951).lineBetween(x - half * 0.52, top + 10, x - 5, top + 22)
        .lineBetween(x - 5, top + 22, x + 5, top + 19);
      g.lineStyle(2, 0xffb65d, 0.8).strokeEllipse(x, 738, width + 15, 8);
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const { zone, collider } of this.landings) {
      if (collider.world) collider.destroy();
      zone.destroy();
    }
    this.landings.length = 0;
    this.art.destroy();
  }
}
