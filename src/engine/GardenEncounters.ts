import type Phaser from 'phaser';
import type { LevelData } from '../data/levels';
import { readCampaignProgress } from '../progress/campaignProgress';
import { getGardenRewards, recordGardenRewards, type EarnedGardenRewards, type EncounterKind } from '../progress/gardenRewards';
import { advanceOrchardRace, type OrchardRace } from './OrchardApple';
import { chamberTide, isChamberEbb, PearlChamber, type ChamberInput } from './PearlChamber';

type Point = { x: number; top: number };
export interface EncounterPlan extends Point { kind: EncounterKind }
export const ENCOUNTER_PLANS: Readonly<Record<number, EncounterPlan>> = {
  5: { kind: 'mole', x: 2640, top: 640 },
  23: { kind: 'snowman', x: 2850, top: 620 },
  47: { kind: 'crab', x: 3900, top: 650 },
  53: { kind: 'robot', x: 6700, top: 640 },
  62: { kind: 'ghost', x: 2000, top: 850 },
};
export const CRYSTAL_POINTS: readonly Point[] = [
  { x: 1700, top: 540 }, { x: 3450, top: 418 }, { x: 4000, top: 578 },
];
export const GOOSE_POINTS: readonly Point[] = [
  { x: 1500, top: 740 }, { x: 4150, top: 700 }, { x: 5050, top: 700 },
];
export const GOOSE_NEST: Point = { x: 4150, top: 700 };
export const PEARL_GATE = {
  valve: { x: 1920, top: 580 }, door: { x: 2050, top: 580 },
  exit: { x: 2355, top: 570 },
} as const;

export interface EncounterSample {
  x: number; y: number; bottom: number; vx: number; vy: number; grounded: boolean;
}
export interface EncounterState {
  elapsed: number; stage: number; direction: number; complete: boolean;
}
export const initialEncounter = (): EncounterState => ({ elapsed: 0, stage: 0, direction: 0, complete: false });

/** The moving characters are visual guides. Their reactions never block a campaign route. */
export function encounterX(plan: EncounterPlan, elapsed: number): number {
  if (plan.kind === 'snowman') return plan.x + Math.sin(elapsed / 520) * 66;
  if (plan.kind === 'mole') return plan.x + Math.sin(elapsed / 820) * 34;
  return plan.x;
}
export function advanceEncounter(plan: EncounterPlan, state: EncounterState, player: EncounterSample, delta: number): EncounterState {
  if (state.complete) return state;
  const near = Math.abs(player.x - plan.x);
  if (near > 550) return { ...state, stage: 0, direction: 0 };
  const elapsed = state.elapsed + Math.min(100, Math.max(0, delta));
  const x = encounterX(plan, elapsed);
  const onFloor = player.grounded && Math.abs(player.bottom - plan.top) < 6;
  let stage = state.stage;
  let direction = state.direction;
  let complete = false;
  switch (plan.kind) {
    case 'mole': {
      // The mole pokes out after the warning. Land above it during the peek.
      const peek = elapsed % 1800 >= 550 && elapsed % 1800 <= 1450;
      complete = peek && !player.grounded && player.vy >= 0 &&
        Math.abs(player.x - x) < 31 && player.bottom >= plan.top - 62 && player.bottom <= plan.top - 12;
      break;
    }
    case 'snowman':
      // Pass the sliding snowman in the air as it crosses the trail.
      complete = !player.grounded && Math.abs(player.x - x) < 29 &&
        player.bottom < plan.top - 28 && player.bottom > plan.top - 175;
      break;
    case 'crab':
      if (stage === 0 && onFloor && near < 58) {
        stage = 1; direction = Math.sign(player.vx) || (player.x < plan.x ? 1 : -1);
      } else if (stage === 1 && near > 120 && Math.sign(player.vx) === -direction) {
        complete = true;
      }
      break;
    case 'robot':
      if (onFloor && Math.abs(player.x - (plan.x - 65)) < 30) stage = Math.max(stage, 1);
      if (stage === 1 && onFloor && Math.abs(player.x - (plan.x + 65)) < 30) complete = true;
      break;
    case 'ghost': {
      // Approach while facing the mirror, then turn away to make the ghost appear.
      const facing = Math.sign(player.vx);
      if (stage === 0 && near < 100 && facing) { stage = 1; direction = facing; }
      else if (stage === 1 && near < 140 && facing === -direction) complete = true;
      break;
    }
  }
  return { elapsed, stage, direction, complete };
}

function touches(player: EncounterSample, point: Point): boolean {
  return Math.abs(player.x - point.x) < 24 && player.bottom >= point.top - 48 && player.y <= point.top + 6;
}
const ENCOUNTER_HINT: Record<EncounterKind, string> = {
  mole: 'Auf den Maulwurf springen', snowman: 'Über den Schneemann springen',
  crab: 'Krabbe anlocken und zurückweichen', robot: 'Auf beide Schalter landen',
  ghost: 'Zum Geist laufen und umkehren',
};
const ENCOUNTER_NAME: Record<EncounterKind, string> = {
  mole: 'Maulwurf', snowman: 'Schneemann', crab: 'Eimerkrabbe', robot: 'Schraubroboter', ghost: 'Spiegelgeist',
};

/**
 * Optional in-world tasks. Call update before normal movement. A true return
 * means the chamber owns the frame. Call markHit on damage/death and finish
 * only when a real goal is reached. Destroy on scene shutdown.
 */
export class GardenEncounters {
  static create(scene: Phaser.Scene, player: Phaser.Physics.Arcade.Sprite, level: LevelData,
    notify: (text: string) => void = () => {}): GardenEncounters | undefined {
    if (![2, 3, 5, 20, 23, 41, 44, 47, 53, 62].includes(level.id)) return undefined;
    return new GardenEncounters(scene, player, level.id, notify);
  }

  private readonly art: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private readonly replay: boolean;
  private readonly earnedMedals: readonly string[];
  private readonly plan?: EncounterPlan;
  private state = initialEncounter();
  private race: OrchardRace = { elapsed: null, playerWon: null };
  private crystals: number[] = [];
  private geese: number[] = [];
  private geeseHome = false;
  private valveTime = 0;
  private doorUsed = false;
  private pearlComplete = false;
  private chamber?: PearlChamber;
  private hit = false;
  private finished = false;
  private clock = 0;
  private destroyed = false;

  private constructor(private readonly scene: Phaser.Scene, private readonly player: Phaser.Physics.Arcade.Sprite,
    private readonly levelId: number, private readonly notify: (text: string) => void) {
    this.plan = ENCOUNTER_PLANS[levelId];
    this.replay = readCampaignProgress().completed.includes(levelId - 1);
    this.earnedMedals = getGardenRewards().medals;
    this.art = scene.add.graphics().setDepth(-1);
    this.label = scene.add.text(0, 0, '', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '17px',
      color: '#fff2c8', backgroundColor: '#365e62', padding: { x: 8, y: 4 } })
      .setOrigin(0.5, 1).setDepth(4).setVisible(false);
  }

  get inChamber(): boolean { return !!this.chamber; }

  leaveChamber(): void { this.chamber?.close(); }

  update(delta: number, input: ChamberInput): boolean {
    if (this.destroyed) return false;
    if (this.chamber) {
      this.chamber.update(delta, input);
      return true;
    }
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (!body?.enable) return false;
    const dt = Math.min(100, Math.max(0, delta));
    this.clock += dt;
    const player: EncounterSample = {
      x: body.center.x, y: body.center.y, bottom: body.bottom, vx: body.velocity.x, vy: body.velocity.y,
      grounded: body.blocked.down || body.touching.down,
    };
    this.art.clear();
    this.label.setVisible(false);

    if (this.plan) {
      const wasComplete = this.state.complete;
      this.state = advanceEncounter(this.plan, this.state, player, dt);
      if (!wasComplete && this.state.complete) this.notify(`${ENCOUNTER_NAME[this.plan.kind]} überlistet!`);
      if (Math.abs(player.x - this.plan.x) < 750) this.drawEncounter(this.plan, player);
    }
    if (this.levelId === 3) {
      CRYSTAL_POINTS.forEach((point, index) => {
        if (!this.crystals.includes(index) && touches(player, point)) {
          this.crystals.push(index);
          this.notify(`Blattkristall ${this.crystals.length}/3`);
        }
        if (!this.crystals.includes(index) && Math.abs(player.x - point.x) < 750)
          this.drawCrystal(point, index);
      });
    }
    if (this.levelId === 41) {
      GOOSE_POINTS.forEach((point, index) => {
        if (!this.geese.includes(index) && touches(player, point)) {
          this.geese.push(index);
          this.notify(`Gans begleitet dich · ${this.geese.length}/3`);
        }
        if (!this.geese.includes(index) && Math.abs(player.x - point.x) < 750)
          this.drawGoose(point.x, point.top - 15 + Math.sin(this.clock / 330 + index) * 2);
      });
      if (this.geese.length === 3 && !this.geeseHome && touches(player, GOOSE_NEST)) {
        this.geeseHome = true;
        this.notify('Alle Gänse sind zuhause!');
      }
      if (!this.geeseHome) this.geese.forEach((_, i) =>
        this.drawGoose(player.x - (i + 1) * 20, player.bottom - 12 + Math.sin(this.clock / 125 + i) * 3));
      if (Math.abs(player.x - GOOSE_NEST.x) < 750) {
        this.art.fillStyle(0xd8a85f).fillEllipse(GOOSE_NEST.x, GOOSE_NEST.top - 3, 52, 12);
        this.art.lineStyle(2, 0x97653f).strokeEllipse(GOOSE_NEST.x, GOOSE_NEST.top - 4, 44, 9);
        if (this.geese.length === 3 && !this.geeseHome) this.hint(GOOSE_NEST, 'Alle Gänse zum Nest bringen');
      }
    }
    if (this.levelId === 44) {
      const { valve, door } = PEARL_GATE;
      if (Math.abs(player.x - door.x) > 65) this.doorUsed = false;
      const atValve = player.grounded && Math.abs(player.bottom - valve.top) < 5 && Math.abs(player.x - valve.x) < 42;
      this.valveTime = Math.max(this.valveTime >= 600 ? 600 : 0,
        atValve ? Math.min(600, this.valveTime + dt) : 0);
      if (Math.abs(player.x - valve.x) < 750) {
        this.art.lineStyle(4, 0xffdfa1).strokeCircle(valve.x, valve.top - 18, 13);
        this.art.lineBetween(valve.x - 9, valve.top - 18, valve.x + 9, valve.top - 18);
        this.art.lineBetween(valve.x, valve.top - 27, valve.x, valve.top - 9);
        if (this.valveTime < 600) this.hint(valve, 'Am Rad kurz stehen bleiben');
      }
      if (Math.abs(player.x - door.x) < 750) {
        const water = chamberTide(this.clock);
        const ebb = isChamberEbb(this.clock);
        this.art.lineStyle(5, this.valveTime >= 600 ? 0x9fe5dc : 0x6a8c9a)
          .strokeRoundedRect(door.x - 20, door.top - 58, 40, 58, 15);
        if (!ebb) {
          const line = door.top - (240 - water) / 182 * 58;
          this.art.lineStyle(3, 0x70d1df, .9).lineBetween(door.x - 27, line, door.x + 27, line);
        }
        if (this.valveTime >= 600 && !this.doorUsed) {
          this.hint(door, ebb ? 'Ebbe · In die Perlenkammer' : 'Flut · Auf Ebbe warten');
          if (ebb && player.grounded && Math.abs(player.bottom - door.top) < 6 && Math.abs(player.x - door.x) < 22) {
            this.doorUsed = true;
            this.chamber = new PearlChamber(this.scene, complete => {
              this.chamber = undefined;
              this.pearlComplete ||= complete;
              if (complete) {
                // Return through the secret exit onto the next permanent shore platform.
                const body = this.player.body as Phaser.Physics.Arcade.Body;
                const exit = PEARL_GATE.exit;
                this.player.setPosition(this.player.x + exit.x - body.center.x,
                  this.player.y + exit.top - body.bottom - 2);
                body.reset(this.player.x, this.player.y);
                body.updateFromGameObject();
                body.prev.copy(body.position);
                body.prevFrame.copy(body.position);
                this.notify('Geheimausgang entdeckt!');
              }
            });
            return true;
          }
        }
      }
    }
    if (this.levelId === 2 && this.replay) {
      this.race = advanceOrchardRace(this.race, player.x, player.y, dt);
      if (Math.abs(player.x - 5140) < 280 && !this.earnedMedals.includes('apple'))
        this.hint({ x: 5140, top: 430 }, 'Den Apfel überholen · Medaille');
    }
    if (this.levelId === 20 && this.replay && player.x < 650 && !this.earnedMedals.includes('ice'))
      this.hint({ x: 370, top: 650 }, this.hit ? 'Ohne Treffer erneut versuchen' : 'Ohne Treffer ans Ziel · Medaille');
    return false;
  }

  markHit(): void { this.hit = true; }

  /** Rewards are committed only on an actual goal, once per run. */
  finish(): string[] {
    if (this.finished) return [];
    this.finished = true;
    const earned: EarnedGardenRewards = {};
    if (this.crystals.length) earned.crystals = this.crystals;
    if (this.geeseHome) { earned.geeseRescued = true; earned.featherCap = true; }
    if (this.pearlComplete) earned.secretExit = true;
    if (this.plan && this.state.complete) earned.encounters = [this.plan.kind];
    if (this.replay && this.levelId === 2 && this.race.playerWon) earned.medals = ['apple'];
    if (this.replay && this.levelId === 20 && !this.hit) earned.medals = ['ice'];
    if (!Object.keys(earned).length) return [];
    const previous = getGardenRewards();
    const next = recordGardenRewards(earned);
    const messages: string[] = [];
    if (next.crystals.length > previous.crystals.length) messages.push('Blattkristalle');
    if (!previous.featherCap && next.featherCap) messages.push('Federkappe freigeschaltet');
    if (!previous.secretExit && next.secretExit) messages.push('Geheimausgang im Bilderbuch');
    if (next.medals.length > previous.medals.length) messages.push('Medaille');
    if (next.encounters.length > previous.encounters.length) messages.push('Begegnung im Bilderbuch');
    return messages;
  }

  private hint(point: Point, text: string): void {
    this.label.setPosition(point.x, point.top - 100).setText(text).setVisible(true);
  }
  private drawCrystal(p: Point, index: number): void {
    const y = p.top - 22 + Math.sin(this.clock / 340 + index) * 3, x = p.x;
    this.art.fillStyle(0x84e8c5, 0.22).fillCircle(x, y, 23);
    this.art.fillStyle(0x71c8b1).fillTriangle(x, y - 16, x - 12, y, x, y + 15);
    this.art.fillStyle(0xd5ffdc).fillTriangle(x, y - 16, x + 12, y, x, y + 15);
    this.art.lineStyle(2, 0x467c79).strokeTriangle(x, y - 16, x - 12, y, x, y + 15)
      .strokeTriangle(x, y - 16, x + 12, y, x, y + 15);
  }
  private drawGoose(x: number, y: number): void {
    this.art.fillStyle(0x997d67).fillEllipse(x, y + 9, 23, 5);
    this.art.fillStyle(0xffefd5).fillEllipse(x, y, 24, 16).fillRoundedRect(x + 4, y - 13, 7, 14, 3);
    this.art.fillStyle(0xfff8e6).fillCircle(x + 8, y - 13, 6);
    this.art.fillStyle(0xf4a35c).fillTriangle(x + 12, y - 14, x + 20, y - 11, x + 12, y - 9);
    this.art.fillStyle(0x4e4651).fillCircle(x + 10, y - 14, 1.8);
  }
  private drawEncounter(plan: EncounterPlan, player: EncounterSample): void {
    const g = this.art, x = encounterX(plan, this.state.elapsed), floor = plan.top;
    const bob = Math.sin(this.clock / 210) * 2;
    const y = floor - 24 + bob;
    g.fillStyle(0x446268, 0.28).fillEllipse(x, floor - 2, 62, 10);
    if (!this.state.complete) this.hint(plan, ENCOUNTER_HINT[plan.kind]);
    switch (plan.kind) {
      case 'mole': {
        const peek = this.state.elapsed % 1800 >= 550 && this.state.elapsed % 1800 <= 1450;
        g.fillStyle(0x96714e).fillEllipse(x, floor - 4, 58, 13);
        if (!peek && !this.state.complete) {
          g.fillStyle(0xcd9e6d).fillEllipse(x, floor - 7, 31, 8);
          break;
        }
        g.fillStyle(0x78647b).fillEllipse(x, y + 5, 40, 35);
        g.fillStyle(0xd9a5a1).fillEllipse(x - 15, y + 12, 14, 8).fillEllipse(x + 15, y + 12, 14, 8);
        g.fillStyle(0xf0b49c).fillEllipse(x + 4, y + 1, 15, 9);
        g.fillStyle(0x473e50).fillCircle(x - 7, y - 5, 2.5).fillCircle(x + 10, y - 5, 2.5);
        break;
      }
      case 'snowman':
        g.fillStyle(0x99cad7).fillCircle(x, y + 7, 20).fillCircle(x, y - 17, 15);
        g.fillStyle(0xe7fbff).fillCircle(x - 2, y + 4, 18).fillCircle(x - 2, y - 19, 13);
        g.fillStyle(0x476c84).fillRoundedRect(x - 15, y - 32, 30, 5, 2);
        g.fillStyle(0xf7a05f).fillTriangle(x + 2, y - 18, x + 19, y - 14, x + 2, y - 13);
        g.fillStyle(0x485c71).fillCircle(x - 6, y - 22, 2).fillCircle(x + 4, y - 22, 2);
        g.fillStyle(0x6c9caa).fillCircle(x, y + 1, 2.5).fillCircle(x, y + 10, 2.5);
        break;
      case 'crab': {
        const crabX = x + (this.state.stage && !this.state.complete
          ? this.state.direction * Math.min(60, Math.max(0, Math.abs(player.x - x) - 35) * 0.6) : 0);
        g.fillStyle(0xe48b70).fillEllipse(crabX, y + 5, 46, 26);
        g.lineStyle(4, 0xd2755f);
        for (const side of [-1, 1]) {
          g.lineBetween(crabX + side * 16, y + 5, crabX + side * 28, y + 15);
          g.lineBetween(crabX + side * 17, y + 1, crabX + side * 27, y - 8);
          g.fillStyle(0xf6a57b).fillCircle(crabX + side * 27, y - 10, 7);
        }
        g.fillStyle(0xd7e9e9).fillRoundedRect(crabX - 15, y - 20, 30, 19, 5);
        g.lineStyle(2, 0x658692).strokeRoundedRect(crabX - 15, y - 20, 30, 19, 5);
        g.fillStyle(0x473d50).fillCircle(crabX - 8, y - 1, 2).fillCircle(crabX + 8, y - 1, 2);
        break;
      }
      case 'robot':
        for (const side of [-1, 1]) {
          const px = x + side * 65;
          g.fillStyle((side === -1 && this.state.stage >= 1) || this.state.complete ? 0x88d7ad : 0xe9ad68)
            .fillRoundedRect(px - 22, floor - 6, 44, 6, 3);
        }
        g.fillStyle(0x7d99a2).fillRoundedRect(x - 22, y - 17, 44, 38, 7);
        g.fillStyle(0xcde3d5).fillRoundedRect(x - 17, y - 13, 34, 24, 5);
        g.fillStyle(0x486573).fillCircle(x - 8, y - 3, 4).fillCircle(x + 8, y - 3, 4);
        g.lineStyle(3, 0xf1ba72).lineBetween(x, y - 17, x + 5 * Math.sin(this.clock / 180), y - 28);
        g.fillStyle(0xffdd88).fillCircle(x + 5 * Math.sin(this.clock / 180), y - 29, 4);
        break;
      case 'ghost': {
        const reflection = this.state.stage ? Math.sign(player.x - x) * 5 : 0;
        g.fillStyle(0x715f91).fillRoundedRect(x - 29, floor - 72, 58, 68, 23);
        g.fillStyle(0x6885a4).fillRoundedRect(x - 24, floor - 67, 48, 57, 19);
        g.lineStyle(2, 0xb9dcec).strokeRoundedRect(x - 21, floor - 64, 42, 51, 17);
        g.fillStyle(0xad9add).fillEllipse(x + reflection, floor - 36, 27, 24);
        g.fillStyle(0xede2ff).fillCircle(x + reflection - 6, floor - 39, 3)
          .fillCircle(x + reflection + 6, floor - 39, 3);
        g.fillStyle(0xad9add, this.state.stage || this.state.complete ? 0.95 : 0.72)
          .fillRoundedRect(x - 20, y - 20, 40, 37, 17);
        for (let i = 0; i < 3; i++) g.fillCircle(x - 13 + i * 13, y + 16, 7);
        g.fillStyle(0xede2ff).fillCircle(x - 7, y - 5, 6).fillCircle(x + 7, y - 5, 6);
        g.fillStyle(0x594d7b).fillCircle(x - 7, y - 4, 2.5).fillCircle(x + 7, y - 4, 2.5);
        break;
      }
    }
    if (this.state.complete) {
      g.lineStyle(3, 0xffdf8f).strokeCircle(x, y - 35, 8);
      g.fillStyle(0xffedb2).fillCircle(x, y - 35, 4);
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.chamber?.destroy();
    this.chamber = undefined;
    this.art.destroy();
    this.label.destroy();
  }
}
