import type Phaser from 'phaser';

export const COURTYARD_AWNINGS = [
  { left: 1500, right: 1860, top: 760, awning: { x: 1800, y: 689, width: 104 }, color: 0xda6882 },
  { left: 2860, right: 3240, top: 780, awning: { x: 3180, y: 701, width: 104 }, color: 0x489bad },
] as const;

export const TIDAL_SHELLS = [
  { x: 970, y: 782 }, { x: 1100, y: 756 }, { x: 1240, y: 756 }, { x: 1385, y: 777 },
  { x: 2180, y: 688 }, { x: 2315, y: 705 }, { x: 2450, y: 827 },
  { x: 2590, y: 813 }, { x: 2730, y: 816 }, { x: 2880, y: 704 },
] as const;

export const COOLING_LEDGE = { x: 2665, top: 456, width: 90 };
export const CRATER_RINGS = [
  { x: 1010, y: 500, width: 100 }, { x: 1120, y: 692, width: 82 },
  { x: 1518, y: 819, width: 99 }, { x: 1785, y: 780, width: 100 },
  { x: 2010, y: 940, width: 130 },
] as const;

/** Landed feet are used so passing out of sight above a branch never opens it. */
export function landsAt(body: Phaser.Physics.Arcade.Body, left: number, right: number, top: number) {
  return body.enable && (body.blocked.down || body.touching.down) && body.right >= left &&
    body.left <= right && Math.abs(body.bottom - top) < 4;
}

export function awningOpening(age: number) {
  return 1 - (1 - clampUnit(age / 420)) ** 3;
}

function clampUnit(value: number) { return Math.min(1, Math.max(0, value)); }

export function tideReveal(age: number) {
  return clampUnit(age / 1050);
}

export class MiddleWorldScenes {
  private readonly art: Phaser.GameObjects.Graphics;
  private readonly curtain: Phaser.GameObjects.Graphics;
  private readonly landings: { zone: Phaser.GameObjects.Zone; collider: Phaser.Physics.Arcade.Collider }[] = [];
  private readonly courtAge = [-1, -1];
  private readonly rings = new Set<number>();
  private tideAge = -1;
  private tideShell = 0;
  private ringAge = 0;
  private lastRing = -1;
  private coolAge = -1;
  private cooledReward = false;

  constructor(
    scene: Phaser.Scene,
    private readonly player: Phaser.Physics.Arcade.Sprite,
    private readonly levelId: number,
    private readonly note: (index: number) => void,
    private readonly reward: () => void = () => {},
  ) {
    this.art = scene.add.graphics().setDepth(5);
    this.curtain = scene.add.graphics().setDepth(-10);
    if (levelId === 38) {
      for (const { awning } of COURTYARD_AWNINGS) this.createLanding(scene, awning.x, awning.y, awning.width, false);
      this.drawCourts();
    }
    if (levelId === 55) {
      this.createLanding(scene, COOLING_LEDGE.x, COOLING_LEDGE.top, COOLING_LEDGE.width, false);
      this.drawCoolingLedge();
    }
    if (levelId === 58) {
      for (const i of [1, 2]) {
        const ring = CRATER_RINGS[i];
        this.createLanding(scene, ring.x, ring.y, ring.width, true);
      }
      this.drawCrater();
    }
  }

  private createLanding(scene: Phaser.Scene, x: number, y: number, width: number, enabled: boolean) {
    const zone = scene.add.zone(x, y + 6, width, 12);
    scene.physics.add.existing(zone, true);
    const body = zone.body as Phaser.Physics.Arcade.StaticBody;
    body.checkCollision.down = body.checkCollision.left = body.checkCollision.right = false;
    body.enable = enabled;
    const collider = scene.physics.add.collider(this.player, zone);
    this.landings.push({ zone, collider });
  }

  update(delta: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (!body?.enable) return;
    if (this.levelId === 38) this.updateCourts(body, delta);
    if (this.levelId === 44) this.updateTide(body, delta);
    if (this.levelId === 55) this.updateCoolingLedge(body, delta);
    if (this.levelId === 58) this.updateCrater(body, delta);
  }

  private updateCourts(body: Phaser.Physics.Arcade.Body, delta: number) {
    let redraw = false;
    for (const [index, court] of COURTYARD_AWNINGS.entries()) {
      const age = this.courtAge[index];
      if (age < 0 && !landsAt(body, court.left, court.right, court.top)) continue;
      if (age >= 420) continue;
      if (age < 0) this.note(index);
      this.courtAge[index] = Math.min(420, Math.max(0, age) + delta);
      if (this.courtAge[index] >= 420) (this.landings[index].zone.body as Phaser.Physics.Arcade.StaticBody).enable = true;
      redraw = true;
    }
    if (redraw) this.drawCourts();
  }

  private drawCourts() {
    const g = this.art.clear();
    for (const [i, { awning, color }] of COURTYARD_AWNINGS.entries()) {
      const opening = awningOpening(this.courtAge[i]);
      const right = awning.x + awning.width / 2;
      const width = Math.max(18, awning.width * opening);
      const left = right - width;
      const y = awning.y;
      g.fillStyle(0x483544).fillRoundedRect(left - 2, y - 2, width + 4, 21, 8);
      g.fillStyle(color).fillRoundedRect(left, y, width, 16, 7);
      for (let offset = 8; offset < width - 5; offset += 16) {
        g.fillStyle(0xffeba7, 0.88).fillRoundedRect(left + offset, y + 1, 7, 16, 3);
      }
      g.fillStyle(0xffedd3).fillCircle(right - 3, y + 7, 5);
    }
  }

  private updateTide(body: Phaser.Physics.Arcade.Body, delta: number) {
    if (this.tideAge < 0 && body.center.x < 540) return;
    const beginsWithFoam = this.tideAge < 1050;
    this.tideAge = Math.min(1050, Math.max(0, this.tideAge) + delta);
    const revealed = tideReveal(this.tideAge);
    if (beginsWithFoam) {
      const water = this.curtain.clear();
      if (revealed < 1) {
        // The foam recedes along the first bay while the rocks remain readable.
        const foamX = 730 + revealed * 925;
        water.fillStyle(0x69d9d4, 0.33).fillEllipse(foamX, 724, 238, 60);
        water.lineStyle(4, 0xf7ffff, 0.8).strokeEllipse(foamX, 721, 201, 34);
      }
    }
    const end = Math.floor(TIDAL_SHELLS.length * revealed);
    const shell = TIDAL_SHELLS[this.tideShell];
    const collected = shell && this.tideShell < end && Math.abs(body.center.x - shell.x) < 30 && Math.abs(body.center.y - shell.y) < 55;
    if (collected) {
      this.tideShell++;
      this.note((this.tideShell - 1) % 3);
      if (this.tideShell === TIDAL_SHELLS.length) this.reward();
    }
    if (!beginsWithFoam && !collected) return;
    const marks = this.art.clear();
    for (let index = this.tideShell; index < end; index++) {
      const { x, y } = TIDAL_SHELLS[index];
      marks.fillStyle(index === this.tideShell ? 0xf8cb78 : 0xf99184).fillEllipse(x, y, 26, 19);
      marks.fillStyle(0xfdf0bb).fillTriangle(x - 7, y + 6, x, y - 8, x + 7, y + 6);
      marks.lineStyle(2, 0xa65c74).strokeEllipse(x, y, 26, 19);
    }
  }

  private updateCoolingLedge(body: Phaser.Physics.Arcade.Body, delta: number) {
    if (this.coolAge < 0 && !landsAt(body, 2130, 2500, 410)) return;
    if (this.coolAge < 900) {
      this.coolAge = Math.min(900, Math.max(0, this.coolAge) + delta);
      if (this.coolAge === 900) {
        (this.landings[0].zone.body as Phaser.Physics.Arcade.StaticBody).enable = true;
        this.note(0);
      }
      this.drawCoolingLedge();
    }
    if (this.coolAge === 900 && !this.cooledReward && landsAt(body, 2706, 2854, 540)) {
      this.cooledReward = true;
      this.note(2);
      this.reward();
    }
  }

  private drawCoolingLedge() {
    const { x, top, width } = COOLING_LEDGE;
    const g = this.art.clear();
    const hot = this.coolAge < 900;
    const cooling = clampUnit(this.coolAge / 900);
    const y = top + (hot ? 5 * Math.sin(cooling * 12) : 0);
    g.fillStyle(hot ? 0xcd5536 : 0x634957).fillRoundedRect(x - width / 2, y, width, 19, 6);
    g.lineStyle(3, hot ? 0xffb95b : 0xf3b6a1).beginPath()
      .moveTo(x - 39, y + 5).lineTo(x - 24, y + 7).lineTo(x - 16, y + 3)
      .lineTo(x + 7, y + 6).lineTo(x + 24, y + 3).lineTo(x + 39, y + 7).strokePath();
    if (hot) {
      for (let i = 0; i < 4; i++) {
        g.fillStyle(0xffc891, (1 - cooling) * 0.43).fillEllipse(x - 24 + i * 15, y - 8 - i * 4, 13, 5);
      }
    }
  }

  private updateCrater(body: Phaser.Physics.Arcade.Body, delta: number) {
    let redraw = this.ringAge > 0;
    this.ringAge = Math.max(0, this.ringAge - delta);
    for (const [index, ring] of CRATER_RINGS.entries()) {
      if (this.rings.has(index) || !landsAt(body, ring.x - ring.width / 2, ring.x + ring.width / 2, ring.y)) continue;
      redraw = true;
      this.rings.add(index);
      this.lastRing = index;
      this.ringAge = 450;
      this.note(index % 3);
    }
    if (redraw) this.drawCrater();
  }

  private drawCrater() {
    const g = this.art.clear();
    for (const [i, { x, y, width }] of CRATER_RINGS.entries()) {
      if (i === 1 || i === 2) {
        g.fillStyle(0x684954).fillRoundedRect(x - width / 2, y, width, 12, 5);
        g.fillStyle(0xc29382).fillRoundedRect(x - width / 2 + 2, y, width - 4, 5, 2);
      }
      const reached = this.rings.has(i);
      const glow = i === this.lastRing ? this.ringAge / 450 : 0;
      g.lineStyle(3, reached ? 0xffd384 : 0xf4a67e, 0.72).strokeEllipse(x, y - 8, width - 8, 12);
      if (glow > 0) g.lineStyle(3, 0xffda90, glow).strokeEllipse(x, y - 15, width + (1 - glow) * 36, 24);
    }
  }

  destroy(): void {
    for (const { zone, collider } of this.landings) {
      if (collider.world) collider.destroy();
      zone.destroy();
    }
    this.landings.length = 0;
    this.art.destroy();
    this.curtain.destroy();
  }
}
