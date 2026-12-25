import type Phaser from 'phaser';
import { getBiomeGravity, PHYSICS } from '../config';
import type { LevelData, Platform, WindZone } from '../data/levels';
import { CLOUD_HOP, cloudRecoveryGuides, OASIS_FLIGHTS, PIPE_BRICK, PIPE_SEQUENCE, SECRET_LEDGE, SUN_MIRRORS, TERRACES } from '../data/levels/earlyScenes';

export const WARNING_MS = 720;
const WIND_CUE_MS = 520;
const WIND_PUSH_MS = 260;
const CLOUD_GRAVITY = getBiomeGravity('sky-clouds');
const CLOUD_FLIGHT = (PHYSICS.JUMP_SPEED + Math.sqrt(PHYSICS.JUMP_SPEED ** 2 -
  2 * CLOUD_GRAVITY * (CLOUD_HOP.launchTop - CLOUD_HOP.landingTop))) / CLOUD_GRAVITY;

export function windPhase(elapsed: number, interval: number, field: number) {
  const phase = elapsed % interval;
  const direction = (Math.floor(elapsed / interval) + field) % 2 ? -1 : 1;
  return { direction, warning: phase >= interval - WIND_CUE_MS, blowing: phase >= interval - WIND_PUSH_MS };
}

export function countTerraceCoins(coins: ReadonlyArray<{ x: number; y: number }>) {
  return TERRACES.map(terrace => coins.filter(coin => coin.x >= terrace.left && coin.x < terrace.right &&
    coin.y >= terrace.top && coin.y <= terrace.bottom).length);
}

type Flight = typeof OASIS_FLIGHTS[number];
type Mark = { x: number; y: number; age: number; ice: boolean };

export class EarlyScenes {
  private readonly art: Phaser.GameObjects.Graphics;
  private elapsed = 0;
  private pipeTriggered = false;
  private readonly pipeStarts: number[] = [];
  private readonly flights = new Map<Flight, number>();
  private readonly mirrors = new Map<number, number>();
  private readonly marks: Mark[] = [];
  private lastMarkX?: number;
  private inWater = false;
  private airBubble?: { x: number; y: number; at: number };
  private vineRevealAt?: number;
  private towerTarget?: Platform;
  private cloudRingAt = -Infinity;
  private onLaunchCloud = false;
  private readonly warnings: { x: number; y: number; ground: number; at: number; spawn: (y?: number) => void }[] = [];
  private readonly coinSprites: Phaser.GameObjects.Sprite[];
  private readonly terraceTotals: number[];
  private readonly cloudGuides: ReturnType<typeof cloudRecoveryGuides>;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Physics.Arcade.Sprite,
    private readonly level: LevelData,
    coins: Phaser.Physics.Arcade.StaticGroup,
    private readonly note: (step: number) => void,
  ) {
    this.art = scene.add.graphics().setDepth(8);
    this.coinSprites = level.id === 5 ? [...coins.getChildren()] as Phaser.GameObjects.Sprite[] : [];
    this.terraceTotals = level.id === 5 ? countTerraceCoins(this.coinSprites) : [];
    this.cloudGuides = cloudRecoveryGuides(level);
  }

  hitBlock(x: number, y: number): void {
    if (this.level.id !== 3 || Math.abs(x - PIPE_BRICK.x) > 2 || Math.abs(y - PIPE_BRICK.y) > 2) return;
    this.pipeTriggered = true;
  }

  hintAtFlag(): string | undefined {
    if (this.level.id !== 5) return;
    const remaining = this.remainingCoins();
    const nearest = remaining.reduce((last, count, i) => count > 0 ? i : last, -1);
    return nearest >= 0 ? `← ${TERRACES[nearest].name} – ${remaining[nearest]}` : undefined;
  }

  private remainingCoins() {
    return countTerraceCoins(this.coinSprites.filter(coin => coin.active));
  }

  windVelocity(zone: WindZone): number {
    const phase = windPhase(this.elapsed, zone.intervalMs ?? 3000, (this.level.windZones ?? []).indexOf(zone));
    return phase.blowing ? phase.direction * zone.strength : 0;
  }

  queueHazard(x: number, spawn: (y?: number) => void): boolean {
    if (![12, 24, 36, 54, 66].includes(this.level.id)) return false;
    if (x < 30 || x > this.level.width - 30) return true;
    const camera = this.scene.cameras.main;
    if ((this.level.id === 36 || this.level.id === 54) &&
      (x < camera.scrollX + 24 || x > camera.scrollX + camera.width - 24)) return true;
    const ground = this.level.platforms.reduce((best, platform) => {
      const top = platform.y - platform.h / 2;
      return Math.abs(platform.x - x) < platform.w / 2 && top >= this.player.y - 80 ? Math.min(top, best) : best;
    }, this.level.height - 55);
    const y = [36, 54].includes(this.level.id)
      ? Math.max(40, Math.min(this.player.y - 110, ground - 180))
      : Math.max(-50, Math.min(this.player.y - 175, ground - 230));
    this.warnings.push({ x, y, ground, at: this.elapsed + WARNING_MS, spawn });
    return true;
  }

  update(delta: number): void {
    this.elapsed += Math.max(0, delta);
    this.art.clear();
    switch (this.level.id) {
      case 3: this.drawPipes(); break;
      case 4: this.drawVineFork(); break;
      case 5: this.drawTerraces(); break;
      case 6: this.drawWind(); break;
      case 8: this.drawOasis(); break;
      case 9: this.drawMirrors(); break;
      case 12:
      case 24:
      case 36:
      case 54:
      case 66: this.drawWarnings(); break;
      case 14: this.drawAirGalleries(); break;
      case 19: this.drawSnowMarks(delta); break;
      case 25: this.drawCloudHop(); break;
      case 26: this.drawKites(); break;
      case 28: this.drawCloudTower(); break;
      case 30: this.drawCloudFall(); break;
    }
  }

  private drawCloudHop(): void {
    const body = this.player.body;
    const { launchX, launchTop } = CLOUD_HOP;
    const onCloud = !!body?.enable && (body.blocked.down || body.touching.down) &&
      Math.abs(body.bottom - launchTop) < 3 && Math.abs(body.center.x - launchX) < 150;
    if (onCloud && !this.onLaunchCloud) this.cloudRingAt = this.elapsed;
    this.onLaunchCloud = onCloud;

    this.art.lineStyle(2, 0x567ca6, 0.8).strokeEllipse(launchX, launchTop - 12, 28, 12);
    const age = (this.elapsed - this.cloudRingAt) / 1000;
    for (const delay of [0, 0.11, 0.22]) {
      const t = age - delay;
      if (t < 0 || t > CLOUD_FLIGHT) continue;
      const x = launchX + PHYSICS.HORIZONTAL_SPEED * t;
      const y = launchTop - 12 - PHYSICS.JUMP_SPEED * t + CLOUD_GRAVITY * t ** 2 / 2;
      this.art.lineStyle(3, 0x567ca6, 0.85 - delay).strokeEllipse(x, y, 24 - delay * 28, 13 - delay * 16);
    }
  }

  /** Show the durable cloud immediately below each crumbling route before the player commits. */
  private drawCloudFall(): void {
    for (const guide of this.cloudGuides) {
      if (Math.abs(this.player.x - guide.sourceX) > 760) continue;
      const drop = guide.landingTop - guide.sourceTop;
      this.art.fillStyle(0x9be2a7, 0.62).fillTriangle(
        guide.sourceX - 7, guide.sourceTop + 12,
        guide.sourceX + 7, guide.sourceTop + 12,
        guide.sourceX, guide.sourceTop + 23,
      );
      const steps = Math.max(2, Math.floor(drop / 30));
      for (let i = 1; i < steps; i++) {
        const progress = i / steps;
        const y = guide.sourceTop + 14 + (drop - 24) * progress;
        const x = guide.sourceX + Math.sin(this.elapsed / 270 + i) * (4 + progress * 8);
        this.art.fillStyle(i % 2 ? 0x9be2a7 : 0xe7d887, 0.54).fillEllipse(x, y, 9, 5);
      }
      this.art.lineStyle(3, 0x75bd8c, 0.86)
        .strokeEllipse(guide.landingX, guide.landingTop - 3, Math.min(guide.landingWidth * 0.72, 96), 10);
      this.art.fillStyle(0xc5e59d, 0.7).fillEllipse(guide.landingX, guide.landingTop - 3, 24, 5);
    }
  }

  private drawPipes() {
    const g = this.art;
    if (!this.pipeTriggered) {
      g.fillStyle(0xffd372, 0.55 + 0.24 * Math.sin(this.elapsed / 180))
        .fillTriangle(1950, 448, 1944, 456, 1956, 456);
      return;
    }
    const next = PIPE_SEQUENCE[this.pipeStarts.length];
    const last = this.pipeStarts[this.pipeStarts.length - 1] ?? -Infinity;
    if (next && this.player.x >= next.x - 465 && this.elapsed - last >= 440) {
      this.note(this.pipeStarts.length);
      this.pipeStarts.push(this.elapsed);
    }
    for (const [step, start] of this.pipeStarts.entries()) {
      const pipe = PIPE_SEQUENCE[step];
      const local = this.elapsed - start;
      if (local >= 950) continue;
      const progress = local / 950;
      g.lineStyle(3, 0xfff7c5, 1 - progress).strokeEllipse(pipe.x, pipe.y - local * 0.063, 18 + local * 0.031, 8 + local * 0.017);
    }
    if (this.pipeStarts.length === PIPE_SEQUENCE.length) {
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4 + this.elapsed / 1600;
        g.fillStyle(i % 2 ? 0xffe273 : 0xa8db85, 0.85)
          .fillEllipse(SECRET_LEDGE.x + Math.cos(angle) * 25, SECRET_LEDGE.y - 12 + Math.sin(angle) * 15, 10, 5);
      }
    }
  }

  private drawVineFork() {
    const vine = this.level.vines?.[0];
    if (!vine || Math.abs(this.player.x - vine.x) > 480) return;
    const { x, y } = vine;
    if (this.vineRevealAt === undefined && Math.abs(this.player.x - x) < 170 && Math.abs(this.player.y - y) < 180) {
      this.vineRevealAt = this.elapsed;
    }
    const reveal = this.vineRevealAt === undefined ? 0 : Math.min(1, (this.elapsed - this.vineRevealAt) / 480);
    for (let i = 0; i < 17; i++) {
      const root = x - 44 + i * 5.5;
      const side = root < x ? -1 : 1;
      const tip = root + side * reveal * 24 + 2 * Math.sin(this.elapsed / 155 + i);
      const height = 22 + i % 4 * 5;
      this.art.lineStyle(3, i % 2 ? 0xabd178 : 0x5d9e76)
        .lineBetween(root, y - 2, tip, y - height * (1 - reveal * 0.6));
    }
    if (reveal > 0) {
      this.art.fillStyle(0xffeb9c, reveal * 0.8).fillTriangle(x - 7, y - 45, x + 7, y - 45, x, y - 54);
    }
  }

  private drawAirGalleries() {
    const zone = this.level.waterZones?.find(({ x, y, w, h }) =>
      this.player.x >= x && this.player.x <= x + w && this.player.y >= y && this.player.y <= y + h);
    if (zone) {
      this.inWater = true;
      this.airBubble = { x: this.player.x + 27, y: zone.y - 15, at: this.elapsed };
    } else if (this.inWater) {
      this.inWater = false;
      this.note(1);
    }
    if (!this.airBubble) return;
    const age = this.elapsed - this.airBubble.at;
    if (age > 760 || this.inWater) return;
    const x = this.airBubble.x;
    const y = this.airBubble.y - age / 35;
    const opacity = 1 - age / 760;
    this.art.fillStyle(0xa2edfa, opacity * 0.75).fillCircle(x, y, 15)
      .fillStyle(0xf4ffff, opacity).fillEllipse(x - 5, y - 7, 8, 4)
      .fillStyle(0x4c698a, opacity).fillCircle(x - 4, y, 2).fillCircle(x + 4, y, 2)
      .fillEllipse(x, y + 5, 5, 2);
  }

  private drawKites() {
    for (const [index, zone] of (this.level.windZones ?? []).entries()) {
      const anchorX = zone.x + 24;
      const anchorY = zone.y + zone.h - 12;
      if (Math.abs(this.player.x - anchorX) > 900) continue;
      const phase = windPhase(this.elapsed, zone.intervalMs ?? 3000, index);
      const x = anchorX + phase.direction * (phase.warning ? 93 : 44);
      const y = anchorY - (phase.warning ? 128 : 95);
      this.art.lineStyle(3, 0x816a82).lineBetween(x, y + 23, (x + anchorX) / 2, (y + anchorY) / 2 + (phase.warning ? 12 : 37))
        .lineBetween((x + anchorX) / 2, (y + anchorY) / 2 + (phase.warning ? 12 : 37), anchorX, anchorY);
      this.art.fillStyle(0xe688af).fillTriangle(x, y - 18, x, y + 23, x - 17, y)
        .fillStyle(phase.blowing ? 0xffee9e : 0xf7b8ad).fillTriangle(x, y - 18, x + 17, y, x, y + 23);
    }
  }

  private drawTerraces() {
    const remaining = this.remainingCoins();
    for (const [i, item] of TERRACES.entries()) {
      if (Math.abs(this.player.x - item.x) > 760) continue;
      const open = remaining[i] === 0;
      const growth = this.terraceTotals[i] > 0 ? 1 - remaining[i] / this.terraceTotals[i] : 0;
      const g = this.art;
      g.lineStyle(4, 0x569066).lineBetween(item.x, item.y, item.x, item.y + 27);
      for (let petal = 0; petal < Math.floor(growth * 8); petal++) {
        const angle = petal * Math.PI / 4;
        g.fillStyle(0xfff3da).fillEllipse(item.x + 11 * Math.cos(angle), item.y + 11 * Math.sin(angle), 10, 9);
      }
      g.fillStyle(open ? 0xffca58 : 0xd69abd).fillEllipse(item.x, item.y, 17 - growth * 4, 20 - growth * 7);
      if (!open) {
        g.fillStyle(0xffe180).fillCircle(item.x + 14, item.y - 13, 4);
      }
    }
  }

  private drawWind() {
    for (const [index, zone] of (this.level.windZones ?? []).entries()) {
      if (Math.abs(this.player.x - zone.x) > 1000) continue;
      const phase = windPhase(this.elapsed, zone.intervalMs ?? 3000, index);
      const hubX = zone.x + 46;
      const hubY = zone.y + zone.h - 76;
      const g = this.art;
      g.fillStyle(0xa06356).fillTriangle(hubX - 18, hubY + 54, hubX, hubY - 13, hubX + 18, hubY + 54);
      const turn = this.elapsed * 0.003 * phase.direction;
      for (let i = 0; i < 4; i++) {
        const angle = turn + i * Math.PI / 2;
        g.lineStyle(7, phase.warning ? 0xffd57f : 0xece1b9)
          .lineBetween(hubX, hubY, hubX + 29 * Math.cos(angle), hubY + 29 * Math.sin(angle));
      }
      if (!phase.warning) continue;
      for (let i = 0; i < 18; i++) {
        const x = zone.x + zone.w * (i + 1) / 19;
        const y = zone.y + zone.h - 10 + (i % 3) * 4;
        const lean = phase.direction * (phase.blowing ? 20 : 9);
        g.lineStyle(3, phase.blowing ? 0xfff7cc : 0x8ac682).lineBetween(x, y, x + lean, y - 19);
      }
    }
  }

  private drawOasis() {
    const g = this.art;
    for (const flight of OASIS_FLIGHTS) {
      if (!this.flights.has(flight) && Math.abs(this.player.x - flight.x) < 105 && Math.abs(this.player.y - flight.y) < 125) {
        this.flights.set(flight, this.elapsed);
      }
      const start = this.flights.get(flight);
      if (start === undefined) continue;
      for (let i = 0; i < 5; i++) {
        const progress = (this.elapsed - start - i * 70) / 1100;
        if (progress < 0 || progress > 1) continue;
        const x = flight.x + (flight.tx - flight.x) * progress;
        const y = flight.y + (flight.ty - flight.y) * progress - 46 * Math.sin(progress * Math.PI) - 9 * i;
        const wing = 3 + 6 * Math.sin(this.elapsed / 52 + i);
        g.lineStyle(3, i % 2 ? 0x5b6a82 : 0xa86a51)
          .lineBetween(x - 9, y - wing, x, y).lineBetween(x, y, x + 10, y - wing);
      }
    }
    if (this.player.x > 2200 && this.player.x < 4170) {
      const course = [{ x: 2400, y: 1056 }, { x: 2840, y: 1056 }, { x: 2950, y: 956 },
        { x: 3220, y: 846 }, { x: 3480, y: 736 }, { x: 3690, y: 626 }, { x: 3910, y: 626 }];
      for (let i = 1; i < course.length; i++) {
        const a = course[i - 1], b = course[i];
        g.lineStyle(4, 0x76c9da, 0.7).lineBetween(a.x, a.y, b.x, b.y);
        const t = 1 - (this.elapsed / 940 + i * 0.24) % 1;
        g.fillStyle(0xc7ffff, 0.85).fillEllipse(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 12, 3);
      }
    }
  }

  private drawMirrors() {
    for (const [index, mirror] of SUN_MIRRORS.entries()) {
      if (Math.abs(this.player.x - mirror.x) > 575) continue;
      const g = this.art;
      g.fillStyle(0xf9d17d).fillEllipse(mirror.x, mirror.y, 34, 14);
      g.fillStyle(0xfff5d7).fillEllipse(mirror.x, mirror.y - 2, 23, 6);
      if (!this.mirrors.has(index) && Math.hypot(this.player.x - mirror.x, this.player.y - mirror.y) < 145) {
        this.mirrors.set(index, this.elapsed);
        this.note(index + 1);
      }
      const start = this.mirrors.get(index);
      if (start === undefined) continue;
      const progress = Math.min(1, (this.elapsed - start) / 380);
      const beamX = mirror.x + (mirror.tx - mirror.x) * progress;
      const beamY = mirror.y + (mirror.ty - mirror.y) * progress;
      g.fillStyle(0xffdf81, 0.32).fillTriangle(mirror.x, mirror.y, beamX, beamY - 35, beamX, beamY + 15);
      g.fillStyle(0xffe59a, 0.75).fillEllipse(beamX, beamY, 64, 10);
    }
  }

  private drawWarnings() {
    const g = this.art;
    const ice = this.level.id === 24;
    const crypt = this.level.id === 66;
    const forest = this.level.id === 36;
    const factory = this.level.id === 54;
    const shadow = ice ? 0x789acf : crypt ? 0x4a395c : forest ? 0x557747 : factory ? 0x46525b : 0x8c654a;
    const falling = ice ? 0xc9f4ff : crypt ? 0xd6b8e7 : forest ? 0xc9db7c : factory ? 0xd7d8ca : 0xffde91;
    for (let i = this.warnings.length - 1; i >= 0; i--) {
      const warning = this.warnings[i];
      if (this.elapsed >= warning.at) {
        this.warnings.splice(i, 1);
        warning.spawn(warning.y);
        continue;
      }
      const t = 1 - (warning.at - this.elapsed) / WARNING_MS;
      if (forest || factory) {
        // Keep a lane marker between the HUD and the thumb controls as the camera moves.
        const camera = this.scene.cameras.main;
        const y = camera.scrollY + Math.min(175, camera.height * 0.34);
        const x = warning.x;
        g.fillStyle(shadow, 0.94).fillTriangle(x - 15, y, x + 15, y, x, y + 20);
        g.fillStyle(falling, 1).fillTriangle(x - 9, y + 3, x + 9, y + 3, x, y + 15);
      }
      if (factory) {
        // A broad rectangular press shadow grows at the exact landing point.
        g.fillStyle(shadow, 0.18 + t * 0.52)
          .fillRoundedRect(warning.x - 18 - 24 * t, warning.ground - 13, 36 + 48 * t, 13, 3);
        g.lineStyle(2, falling, 0.45 + t * 0.5)
          .lineBetween(warning.x - 12, warning.y + 12, warning.x - 12, warning.ground - 13)
          .lineBetween(warning.x + 12, warning.y + 12, warning.x + 12, warning.ground - 13);
      } else {
        g.fillStyle(shadow, 0.55).fillEllipse(warning.x, warning.ground - 3, 26 + 23 * t, 9);
      }
      if (forest) {
        // Leaves gather over the impact location; MiddleDirection keeps its separate branch cue.
        for (let leaf = 0; leaf < 4; leaf++) {
          const travel = (t + leaf * 0.22) % 1;
          const x = warning.x + Math.sin(this.elapsed / 95 + leaf) * (8 + travel * 7);
          const y = warning.y + 11 + travel * Math.max(0, warning.ground - warning.y - 20);
          g.fillStyle(leaf % 2 ? 0xa2c65d : 0xd4d57c, 0.9).fillEllipse(x, y, 11, 6);
        }
        g.lineStyle(2, 0xe3e39a, 0.85).strokeEllipse(warning.x, warning.ground - 4, 48, 12);
      } else if (factory) {
        g.fillStyle(falling, 0.82).fillRoundedRect(warning.x - 10, warning.y - 4, 20, 20, 4);
      } else {
        g.fillStyle(falling, 0.8).fillTriangle(warning.x - 10, warning.y, warning.x + 10, warning.y, warning.x, warning.y + 21);
      }
      if (crypt) {
        g.lineStyle(2, 0x9c79bc, 0.8).lineBetween(warning.x - 19, warning.y + 7, warning.x - 8, warning.y - 2)
          .lineBetween(warning.x + 8, warning.y - 2, warning.x + 20, warning.y + 8);
      }
      for (let chip = 0; chip < 6; chip++) {
        const travel = (t + chip * 0.18) % 1;
        g.fillCircle(warning.x + Math.sin(chip * 39) * 12, warning.y + 10 + travel * (warning.ground - warning.y - 12), ice ? 2.5 : 2);
      }
    }
  }

  private surfaceUnder(x: number, y: number, tolerance: number) {
    return this.level.platforms.find(platform => Math.abs(platform.x - x) < platform.w / 2 &&
      Math.abs(platform.y - platform.h / 2 - y) <= tolerance);
  }

  private drawSnowMarks(delta: number) {
    const body = this.player.body;
    if (body?.enable && (body.blocked.down || body.touching.down)) {
      const x = body.center.x;
      const surface = this.surfaceUnder(x, body.bottom, 3);
      if (surface && Math.abs(x - (this.lastMarkX ?? x - 24)) > (surface.type === 'ice' ? 7 : 20)) {
        this.lastMarkX = x;
        this.marks.push({ x, y: body.bottom - 2, age: 0, ice: surface.type === 'ice' });
        if (this.marks.length > 65) this.marks.shift();
      }
    }
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const mark = this.marks[i];
      mark.age += delta;
      if (mark.age > 2600) this.marks.splice(i, 1);
      else this.art.fillStyle(mark.ice ? 0xf4fbff : 0x88a9c4, 0.85 * (1 - mark.age / 2600))
        .fillEllipse(mark.x, mark.y, mark.ice ? 16 : 9, mark.ice ? 2 : 4);
    }
  }

  private drawCloudTower() {
    const body = this.player.body;
    if (!body?.enable) return;
    if (body.blocked.down || body.touching.down) {
      const ledge = this.surfaceUnder(body.center.x, body.bottom, 3);
      const index = ledge ? this.level.platforms.indexOf(ledge) : -1;
      if (index >= 0) this.towerTarget = this.level.platforms[index + 1];
    }
    const destination = this.towerTarget;
    if (!destination) return;
    const top = destination.y - destination.h / 2;
    const g = this.art;
    for (let i = 0; i < 5; i++) {
      const x = destination.x + Math.sin(this.elapsed / 710 + i * 1.3) * (45 + i * 13);
      g.fillStyle(0xe8f5ff, 0.25).fillEllipse(x, top - 32 - 6 * i, 55, 16);
    }
    g.lineStyle(3, 0xffe491, 0.86).lineBetween(destination.x - 22, top - 1, destination.x + 22, top - 1);
  }

  destroy(): void {
    this.warnings.length = 0;
    this.art.destroy();
  }
}
