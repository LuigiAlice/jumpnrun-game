import type Phaser from 'phaser';

const hill = { x: 5140, y: 430 };
const meadow = { x: 5580, y: 480 };
export const ORCHARD_TRAVEL_MS = 1550;
export const ORCHARD_FINISH_X = meadow.x;

export interface OrchardRace {
  elapsed: number | null;
  playerWon: boolean | null;
}

/** Both the apple and the scene use the same start line and game clock. */
export function advanceOrchardRace(race: OrchardRace, x: number, y: number, delta: number): OrchardRace {
  if (race.elapsed === null && (x < hill.x - 12 || x > hill.x + 85 || Math.abs(y - hill.y) > 245)) return race;
  const elapsed = Math.min(ORCHARD_TRAVEL_MS, (race.elapsed ?? 0) + Math.max(0, delta));
  const playerWon = race.playerWon ?? (x >= meadow.x && Math.abs(y - meadow.y) < 150 && elapsed < ORCHARD_TRAVEL_MS
    ? true : elapsed >= ORCHARD_TRAVEL_MS ? false : null);
  return { elapsed, playerWon };
}

export function orchardApplePosition(elapsedMs: number) {
  const progress = Math.min(1, Math.max(0, elapsedMs / ORCHARD_TRAVEL_MS));
  const x = hill.x + progress * (meadow.x - hill.x);
  const slope = Math.min(1, Math.max(0, (x - 5340) / 100));
  const hop = 25 * Math.abs(Math.sin(progress * Math.PI * 3)) * (1 - progress);
  return { x, y: hill.y + slope * (meadow.y - hill.y) - 21 - hop };
}

/** The apple rolls from the second hill to the basket when the player approaches. */
export class OrchardApple {
  private readonly apple: Phaser.GameObjects.Graphics;
  private race: OrchardRace = { elapsed: null, playerWon: null };

  constructor(scene: Phaser.Scene, private readonly player: Phaser.Physics.Arcade.Sprite) {
    this.apple = scene.add.graphics().setDepth(-6).setPosition(hill.x, hill.y - 21);
    this.apple.fillStyle(0x873b51).fillCircle(0, 0, 20);
    this.apple.fillStyle(0xea5571).fillEllipse(-2, -1, 34, 34);
    this.apple.fillStyle(0xffabb0).fillEllipse(-8, -7, 11, 7);
    this.apple.fillStyle(0x744732).fillRect(0, -25, 3, 10);
    this.apple.fillStyle(0x75b972).fillEllipse(7, -23, 13, 6);
  }

  update(delta: number): void {
    if (this.race.elapsed === ORCHARD_TRAVEL_MS) return;
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (!body?.enable) return;
    this.race = advanceOrchardRace(this.race, body.center.x, body.center.y, delta);
    if (this.race.elapsed === null) return;
    const { x, y } = orchardApplePosition(this.race.elapsed);
    this.apple.setPosition(x, y).setRotation((x - hill.x) / 20);
  }

  destroy(): void {
    this.apple.destroy();
  }
}
