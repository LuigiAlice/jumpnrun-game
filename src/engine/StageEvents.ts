import type Phaser from 'phaser';
import type { LevelData, StageEvent } from '../data/levels';

type StagePlatform = Phaser.Physics.Arcade.StaticBody & { updateFromGameObject: () => void };

/** Contact-triggered stage changes that reveal a playable optional route. */
export class StageEvents {
  private readonly platforms: Phaser.GameObjects.TileSprite[] = [];
  private readonly sensors: Phaser.GameObjects.Zone[] = [];
  private readonly markers: Phaser.GameObjects.Arc[] = [];
  private readonly colliders: Phaser.Physics.Arcade.Collider[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Physics.Arcade.Sprite,
    private readonly level: LevelData,
    private readonly textures: (type: string, height: number, width: number) => string,
    private readonly reward?: (x: number, y: number) => void,
  ) {
    (level.stageEvents || []).forEach(event => this.createEvent(event));
  }

  private createEvent(event: StageEvent): void {
    const sensor = this.scene.add.zone(
      event.trigger.x + event.trigger.w / 2,
      event.trigger.y + event.trigger.h / 2,
      event.trigger.w,
      event.trigger.h,
    );
    this.scene.physics.add.existing(sensor, true);
    this.sensors.push(sensor);
    const marker = this.scene.add.circle(
      event.trigger.x + event.trigger.w / 2,
      event.trigger.y + event.trigger.h / 2,
      13,
      0xffd86d,
      0.85,
    ).setStrokeStyle(3, 0xfff4c6).setDepth(6);
    this.markers.push(marker);

    const last = event.targets[event.targets.length - 1];
    const goalMarker = last && this.reward ? this.scene.add.circle(
      last.x, last.y - last.h / 2 - 28, 9, 0xffde74,
    ).setStrokeStyle(2, 0xfff4c6).setDepth(6).setVisible(false) : undefined;
    if (goalMarker) this.markers.push(goalMarker);
    let prizeClaimed = false;
    const platforms = event.targets.map((target, index) => {
      const texture = this.textures(target.type, target.h, target.w);
      const platform = this.scene.add.tileSprite(target.x, target.y, target.w, target.h, texture);
      platform.setDepth(5);
      this.scene.physics.add.existing(platform, true);
      const body = platform.body as StagePlatform;
      body.setSize(target.w, target.h);
      body.updateFromGameObject();
      body.checkCollision.down = false;
      body.checkCollision.left = false;
      body.checkCollision.right = false;
      this.platforms.push(platform);
      const offset = event.action === 'raise'
        ? { x: 0, y: event.distance }
        : event.action === 'shift'
          ? { x: -event.distance, y: 0 }
          : { x: 0, y: -event.distance };
      platform.setPosition(target.x + offset.x, target.y + offset.y);
      body.updateFromGameObject();
      this.colliders.push(this.scene.physics.add.collider(this.player, platform, () => {
        if (!goalMarker || prizeClaimed || index !== event.targets.length - 1 ||
            !this.player.body?.touching.down) return;
        prizeClaimed = true;
        goalMarker.setVisible(false);
        this.reward?.(target.x, target.y - target.h / 2);
      }));
      body.enable = false;
      return platform;
    });
    const trigger = this.scene.physics.add.overlap(this.player, sensor, () => {
      if (!trigger.active) return;
      trigger.active = false;
      marker.setFillStyle(0x8bd8a4, 1);
      this.activate(event, platforms, () => goalMarker?.setVisible(true));
    });
    this.colliders.push(trigger);
  }

  private activate(event: StageEvent, platforms: Phaser.GameObjects.TileSprite[], ready: () => void): void {
    for (const [offset, platform] of platforms.entries()) {
      const target = event.targets[offset];
      const body = platform.body as StagePlatform;
      this.scene.tweens.add({
        targets: platform,
        x: target.x,
        y: target.y,
        duration: 420 + offset * 100,
        delay: offset * 120,
        ease: 'Sine.easeOut',
        onComplete: () => {
          body.updateFromGameObject();
          body.enable = true;
          if (offset === platforms.length - 1) ready();
        },
      });
    }
  }

  destroy(): void {
    for (const collider of this.colliders) if (collider.world) collider.destroy();
    this.colliders.length = 0;
    for (const sensor of this.sensors) sensor.destroy();
    for (const marker of this.markers) marker.destroy();
    for (const platform of this.platforms) {
      this.scene.tweens.killTweensOf(platform);
      platform.destroy();
    }
    this.sensors.length = 0;
    this.markers.length = 0;
    this.platforms.length = 0;
  }
}
