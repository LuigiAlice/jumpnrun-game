import type Phaser from 'phaser';
import type { LevelData, StageEvent } from '../data/levels';

type StagePlatform = Phaser.Physics.Arcade.StaticBody & { updateFromGameObject: () => void };

/** Contact-triggered stage changes that reveal a playable optional route. */
export class StageEvents {
  private readonly platforms: Phaser.GameObjects.TileSprite[] = [];
  private readonly sensors: Phaser.GameObjects.Zone[] = [];
  private readonly markers: Phaser.GameObjects.Arc[] = [];
  private readonly completed = new Set<number>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Physics.Arcade.Sprite,
    private readonly level: LevelData,
    private readonly textures: (type: string, height: number) => string,
  ) {
    (level.stageEvents || []).forEach((event, index) => this.createEvent(event, index));
  }

  private createEvent(event: StageEvent, index: number): void {
    const sensor = this.scene.add.zone(
      event.trigger.x + event.trigger.w / 2,
      event.trigger.y + event.trigger.h / 2,
      event.trigger.w,
      event.trigger.h,
    );
    this.scene.physics.add.existing(sensor, true);
    this.sensors.push(sensor);
    this.scene.physics.add.overlap(this.player, sensor, () => this.activate(event, index));
    const marker = this.scene.add.circle(
      event.trigger.x + event.trigger.w / 2,
      event.trigger.y + event.trigger.h / 2,
      13,
      0xffd86d,
      0.85,
    ).setStrokeStyle(3, 0xfff4c6).setDepth(6);
    this.markers.push(marker);

    for (const target of event.targets) {
      const texture = this.textures(target.type, target.h);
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
      this.scene.physics.add.collider(this.player, platform);
    }
  }

  private activate(event: StageEvent, index: number): void {
    if (this.completed.has(index)) return;
    this.completed.add(index);
    this.markers[index].setFillStyle(0x8bd8a4, 1);
    const first = this.platforms.length - event.targets.length;
    for (let offset = 0; offset < event.targets.length; offset++) {
      const platform = this.platforms[first + offset];
      const target = event.targets[offset];
      const body = platform.body as StagePlatform;
      const destination = event.action === 'raise'
        ? { x: target.x, y: target.y }
        : event.action === 'shift'
          ? { x: target.x, y: target.y }
          : { x: target.x, y: target.y };
      this.scene.tweens.add({
        targets: platform,
        x: destination.x,
        y: destination.y,
        duration: 420 + offset * 100,
        delay: offset * 120,
        ease: 'Back.Out',
        onUpdate: () => body.updateFromGameObject(),
      });
    }
  }

  destroy(): void {
    for (const sensor of this.sensors) sensor.destroy();
    for (const marker of this.markers) marker.destroy();
    for (const platform of this.platforms) platform.destroy();
    this.sensors.length = 0;
    this.markers.length = 0;
    this.platforms.length = 0;
    this.completed.clear();
  }
}
