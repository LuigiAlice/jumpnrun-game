import type Phaser from 'phaser';
import { drawGardenArt } from './GardenMomentArt';
import { GARDEN_MOMENTS, MOMENT_PALETTES, type MomentArt } from './GardenMomentData';

type Effect = 'grow' | 'roll' | 'fly' | 'feed' | 'rise' | 'spin' | 'light' | 'splash' |
  'open' | 'echo' | 'rain' | 'build' | 'orbit' | 'burst' | 'wave' | 'turn' | 'play' | 'shade';
type Reaction = readonly [Effect, MomentArt];

// The second object answers the player's action. Rows follow the six levels of each world.
const reactions: readonly Reaction[] = [
  ['grow','flower'], ['roll','fruit'], ['fly','bird'], ['feed','bird'], ['rise','earth'], ['burst','wind'],
  ['shade','plant'], ['splash','spring'], ['build','temple'], ['light','sun'], ['roll','beetle'], ['light','lantern'],
  ['turn','fish'], ['play','bubble'], ['splash','fish'], ['open','shell'], ['burst','octopus'], ['wave','wave'],
  ['turn','ice'], ['wave','ice'], ['play','crystal'], ['light','crystal'], ['turn','snowman'], ['rain','plant'],
  ['light','rainbow'], ['fly','kite'], ['play','organ'], ['grow','flower'], ['burst','cloud'], ['rain','acorn'],
  ['roll','acorn'], ['fly','squirrel'], ['wave','ant'], ['grow','fern'], ['roll','squirrel'], ['light','tree'],
  ['roll','cart'], ['fly','bread'], ['spin','wheel'], ['play','chimney'], ['feed','goose'], ['light','tower'],
  ['splash','flower'], ['wave','shell'], ['roll','fruit'], ['wave','boat'], ['turn','crab'], ['light','light'],
  ['fly','toy'], ['turn','cart'], ['play','organ'], ['rise','crane'], ['spin','robot'], ['roll','toy'],
  ['light','lava'], ['rise','bridge'], ['splash','geyser'], ['play','organ'], ['burst','dragon'], ['splash','rainbow'],
  ['spin','clock'], ['turn','ghost'], ['echo','music'], ['open','window'], ['play','choir'], ['light','lantern'],
  ['play','bone'], ['build','arch'], ['roll','drum'], ['open','mirror'], ['rise','statue'], ['build','ruin'],
  ['echo','bird'], ['roll','cliff'], ['fly','eagle'], ['rise','wood'], ['open','egg'], ['build','bridge'],
  ['orbit','comet'], ['orbit','planet'], ['open','station'], ['light','antenna'], ['turn','ufo'], ['orbit','planet'],
  ['open','gate'], ['turn','shield'], ['echo','lever'], ['spin','tower'], ['burst','crown'], ['light','lantern'],
];

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Draw the response in world space. The drawings have no collision bodies. */
export function drawGardenReaction(g: Phaser.GameObjects.Graphics, levelId: number, x: number, floor: number,
  clock: number, age: number): void {
  const reaction = reactions[levelId - 1];
  if (!reaction || !GARDEN_MOMENTS[levelId - 1]) return;
  const [effect, art] = reaction;
  const palette = MOMENT_PALETTES[Math.floor((levelId - 1) / 6)];
  const [base, light, accent] = palette;
  const t = clamp(age / 1800);
  const ease = 1 - (1 - t) ** 3;
  const wave = Math.sin(clock / 250);
  const pic = (px: number, py: number, size = .5, spin = 0) => {
    g.save().translateCanvas(px, py).rotateCanvas(spin);
    drawGardenArt(g, art, 0, 0, palette, clock, t, size);
    g.restore();
  };
  const arc = (cx: number, cy: number, radius: number, color: number, alpha = .8) =>
    g.lineStyle(2, color, alpha).beginPath().arc(cx, cy, radius, Math.PI, 2 * Math.PI).strokePath();

  switch (effect) {
    case 'grow': case 'rise': {
      const height = 28 + ease * 55;
      g.lineStyle(4, base, .9).lineBetween(x - 62, floor - 4, x - 62 + wave * 2, floor - height);
      pic(x - 62, floor - height + 12, .48 + ease * .15);
      pic(x + 65, floor - 3 - ease * 35, .45);
      break;
    }
    case 'roll': {
      // The rolling object arrives at a second, stationary prop.
      const px = x - 78 + ease * 145;
      g.lineStyle(3, accent, .55).strokeEllipse(x + 78, floor - 7, 37, 12);
      g.save().translateCanvas(px, floor - 10).rotateCanvas(ease * Math.PI * 4);
      drawGardenArt(g, art, 0, 12, palette, clock, t, .45);
      g.restore();
      break;
    }
    case 'fly':
      pic(x - 80 + ease * 160, floor - 18 - Math.sin(t * Math.PI) * 55, .54, wave * .08);
      g.lineStyle(2, light, .65).strokeEllipse(x + 75, floor - 7, 24, 7);
      break;
    case 'feed':
      for (let i = 0; i < 3; i++) pic(x - 65 + i * 65, floor - 4 - Math.sin(t * Math.PI) * (8 + i * 4), .42);
      g.fillStyle(accent).fillCircle(x - 65 + ease * 130, floor - 25 - Math.sin(t * Math.PI) * 20, 4);
      break;
    case 'spin': {
      g.save().translateCanvas(x + 58, floor - 30).rotateCanvas(ease * Math.PI * 2 + wave * .1);
      drawGardenArt(g, art, 0, 18, palette, clock, t, .6); g.restore();
      break;
    }
    case 'light': {
      const px = x - 74 + ease * 148;
      g.fillStyle(light, .18).fillTriangle(px, floor - 78, px - 25, floor - 4, px + 25, floor - 4);
      pic(px, floor - 4, .45);
      g.lineStyle(2, light, .8).strokeCircle(px, floor - 40, 13 + wave * 2);
      break;
    }
    case 'splash': case 'rain': case 'wave': {
      const ribbon = floor - 5 - (effect === 'rain' ? 45 : 0);
      g.lineStyle(4, base, .7).beginPath();
      for (let i = 0; i <= 18; i++) {
        const px = x - 84 + i * 9.3;
        const py = ribbon + Math.sin(i * .6 + clock / 190) * 4;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.strokePath();
      for (let i = 0; i < 6; i++) {
        const u = (t + i / 6) % 1;
        const px = x - 72 + i * 29;
        const py = effect === 'rain' ? floor - 70 + u * 66 : floor - 8 - Math.sin(u * Math.PI) * 28;
        g.fillStyle(i % 2 ? light : accent, .85).fillEllipse(px, py, 5, 9);
      }
      pic(x + 58, floor - 4, .46);
      break;
    }
    case 'open': case 'build': {
      const count = effect === 'build' ? 5 : 2;
      for (let i = 0; i < count; i++) {
        const u = clamp(ease * 1.4 - i / count * .4);
        const px = x - 72 + i * 144 / Math.max(1, count - 1);
        const py = floor - 5 - u * (effect === 'build' ? Math.sin(i / (count - 1) * Math.PI) * 38 : 0);
        pic(px + (effect === 'open' ? (i ? 1 : -1) * ease * 12 : 0), py, .48);
      }
      break;
    }
    case 'echo':
      for (let i = 0; i < 4; i++) {
        const u = clamp(ease - i * .12);
        g.lineStyle(2, i % 2 ? accent : light, .85 - i * .14)
          .strokeCircle(x + 76 - u * 152, floor - 19, 9 + i * 2);
      }
      pic(x - 72, floor - 3, .46);
      break;
    case 'orbit': {
      g.lineStyle(2, light, .7).strokeEllipse(x, floor - 29, 140, 42);
      for (let i = 0; i < 3; i++) {
        const a = ease * Math.PI * 2 + i * Math.PI * 2 / 3;
        pic(x + Math.cos(a) * 65, floor - 18 + Math.sin(a) * 19, .32);
      }
      break;
    }
    case 'burst':
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        const r = 9 + ease * 60;
        g.fillStyle(i % 2 ? light : accent, .9 - t * .3)
          .fillCircle(x + Math.cos(a) * r, floor - 35 + Math.sin(a) * r * .52, 4 - t * 1.5);
      }
      pic(x + 60, floor - 3, .45);
      break;
    case 'turn':
      pic(x - 74 + ease * 148, floor - 4, .55, Math.sin(t * Math.PI) * .15);
      arc(x, floor - 8, 24 + ease * 45, light);
      break;
    case 'play':
      for (let i = 0; i < 3; i++) {
        const u = clamp(ease * 1.5 - i * .25);
        pic(x - 62 + i * 62, floor - 4 - Math.sin(u * Math.PI) * 11, .38 + u * .08);
        if (u > .3) arc(x - 62 + i * 62, floor - 21, 10 + u * 12, light, 1 - u * .5);
      }
      break;
    case 'shade':
      g.fillStyle(base, .28).fillEllipse(x, floor - 3, 60 + ease * 80, 14);
      pic(x - 66 + ease * 132, floor - 3, .55);
      break;
  }
}
