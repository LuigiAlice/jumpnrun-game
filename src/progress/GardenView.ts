import { BIOME_MUSIC, midiToFreq } from '../audio/biomeMusic';
import type { Biome } from '../data/levels';
import { albumWorldColours } from './albumArt';
import { CAMPAIGN_LEVELS, type CampaignProgress } from './campaignProgress';
import { gardenPiece, gardenScenes, gardenState } from './garden';
import { actors, apple, companions, festivalLantern, gardenPieceDataUrl, pieceArt, robin } from './gardenArt';
import { gardenRewardLabel, getGardenRewards, setFeatherCapEquipped, type EncounterKind } from './gardenRewards';
import './garden.css';

/** The neutral flower is a menu icon. Only a finished level supplies a collectible. */
export function gardenButton(progress: CampaignProgress): HTMLButtonElement {
  const button = document.createElement('button');
  button.id = 'garden-gate';
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  const index = progress.lastCompletedIndex;
  const piece = index === null ? undefined : gardenPiece(index);
  const count = progress.completed.length;
  button.innerHTML = `
    <svg viewBox="0 0 48 44" aria-hidden="true">
      <g stroke="#24583f" stroke-width="2.2" stroke-linejoin="round">
        <path d="M24 39V19M24 39Q8 40 6 26Q19 24 24 39Q29 23 43 26Q40 40 24 39" fill="#97d64d"/>
        <path d="M24 5C33-2 39 5 35 12C46 14 42 25 33 23C32 33 21 33 19 25C8 30 4 19 12 14C4 6 16-2 24 5Z" fill="#ffefbe"/>
        <circle cx="24" cy="15" r="7" fill="#ffb331"/>
      </g>
    </svg>
    <img alt="" hidden>
    <span>Zaubergarten öffnen<small></small></span>
    <i aria-hidden="true">›</i>`;
  if (index !== null) {
    button.querySelector('svg')!.remove();
    const image = button.querySelector('img')!;
    image.src = gardenPieceDataUrl(index);
    image.hidden = false;
  }
  button.querySelector('small')!.textContent = piece?.name ?? `${count}/${CAMPAIGN_LEVELS} Stücke`;
  const detail = piece ? ` · ${piece.name}` : '';
  button.setAttribute('aria-label', `Zaubergarten öffnen${detail} · ${count} von ${CAMPAIGN_LEVELS} Stücken`);
  return button;
}

type Garden = ReturnType<typeof gardenState>;
type World = Garden['worlds'][number];
type Piece = World['pieces'][number];

const encounterLevels: Record<number, EncounterKind> = { 4: 'mole', 22: 'snowman', 46: 'crab', 52: 'robot', 61: 'ghost' };
function bonusHint(index: number) {
  const name = gardenRewardLabel(index);
  if (!name) return '';
  const rewards = getGardenRewards();
  if (index === 2) return `Blattkristalle ${rewards.crystals.length}/3`;
  const earned = index === 1 ? rewards.medals.includes('apple') : index === 19 ? rewards.medals.includes('ice')
    : index === 40 ? rewards.geeseRescued : index === 43 ? rewards.secretExit
    : rewards.encounters.includes(encounterLevels[index]);
  return `${earned ? '✓' : 'Extra'} ${name}`;
}

function stream(state: Garden) {
  const river = 'M-10 89Q135 160 246 110T555 103T947 124Q1030 174 917 199T600 190T176 220Q-67 258 72 354T455 337T1010 351';
  return `<svg class="stream" viewBox="0 0 1000 460" preserveAspectRatio="none" aria-hidden="true">
    <path d="${river}" stroke="#f4e3a9" stroke-width="58"/>
    <path d="${river}" stroke="#53b7cf" stroke-width="44"/>
    <path d="${river}" stroke="#a9eef4" stroke-width="5" stroke-dasharray="60 35 23 98"/>
    ${state.pond ? '<ellipse cx="516" cy="145" rx="162" ry="49" fill="#6fcfe3" stroke="#dcf8e8" stroke-width="5"/>' : ''}
    ${state.waterfall ? '<path d="M473 0 Q503 34 483 134 H559 Q579 46 534 0" fill="#8ce5fb" stroke="#e0fbff" stroke-width="9"/><ellipse cx="525" cy="136" rx="53" ry="12" fill="#e0fbff"/>' : ''}
    </svg>`;
}

/** A temporary overlay. Neither the selected page nor the continuation point is edited. */
export class GardenView {
  private readonly root = document.createElement('section');
  private readonly state: Garden;
  private readonly previousFocus = document.activeElement;
  private readonly music = new GardenMusic();
  private world?: World;
  private readonly menu = document.querySelector<HTMLElement>('#touch-menu, .desktop-collection');

  constructor(progress: CampaignProgress, private labels: string[], private biomes: Biome[],
    private close: () => void, private play: (index: number) => void) {
    this.state = gardenState(progress);
    this.root.id = 'magic-garden';
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', 'Millis Zaubergarten');
    this.root.onkeydown = event => {
      const current = document.activeElement;
      const arrows: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: this.world ? -3 : -5, ArrowDown: this.world ? 3 : 5 };
      if (current instanceof HTMLButtonElement && Object.prototype.hasOwnProperty.call(arrows, event.key)) {
        const tiles = Array.from(this.root.querySelectorAll<HTMLButtonElement>('[data-world], [data-piece]'));
        const i = tiles.indexOf(current);
        if (i !== -1) {
          event.preventDefault();
          tiles[(i + arrows[event.key] + tiles.length) % tiles.length].focus();
        }
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        if (this.world) this.map(this.world.world);
        else this.close();
      }
      if (event.key === 'Tab') {
        const buttons = Array.from(this.root.querySelectorAll<HTMLButtonElement>('button:not([hidden])'));
        const first = buttons[0], last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    if (this.menu) this.menu.inert = true;
    document.body.append(this.root);
    this.map();
  }

  destroy() {
    this.music.stop();
    this.root.remove();
    if (this.menu) this.menu.inert = false;
    if (this.previousFocus instanceof HTMLElement) this.previousFocus.focus();
  }

  private frame(title: string, actions: string, content: string, footer: string) {
    this.music.stop();
    this.root.innerHTML = `<div class="garden-book">
      <header><button class="garden-exit">‹ Hauptmenü</button><h2>${title}</h2>${actions}</header>
      ${content}
      <footer aria-live="polite">${footer}</footer>
      </div>`;
    this.root.querySelector<HTMLButtonElement>('.garden-exit')!.onclick = this.close;
  }

  private map(focus?: number) {
    this.world = undefined;
    const state = this.state;
    const status = state.festival ? 'Laternenfest' : state.waterfall ? 'Wasserfall' : state.pond ? 'Teich' : 'Lichtung';
    const action = state.festival ? '<button class="concert">Fest spielen ♫</button>' : `<strong>${state.count} / ${CAMPAIGN_LEVELS}</strong>`;
    this.frame('Millis Zaubergarten', action,
      `<div class="garden-map ${state.festival ? 'night' : ''}">${stream(state)}
        ${state.worlds.map(w => {
          const first = w.pieces.find(p => p.earned);
          const color = albumWorldColours(w.world)[0].toString(16).padStart(6, '0');
          return `<button data-world="${w.world + 1}" style="--sky:#${color};--delay:${w.world * .45}s" class="${w.complete ? 'full' : ''}">
            <span class="garden-land">${first ? pieceArt(first.index) : '<span>?</span>'}${state.festival ? festivalLantern : ''}</span>
            <b>${w.world + 1} · ${this.labels[w.world]}</b>
            <span>${w.count}/6${w.complete ? ' ♫' : ''}</span></button>`;
        }).join('')}
      </div>`,
      `<b>${status} · ${state.complete}/15 Welten</b><span>${state.festival ? 'Alle 90 Stücke sind da!' : 'Erreiche ein Zielhaus und lass den Garten wachsen.'}</span>`);
    if (getGardenRewards().featherCap) {
      const cap = document.createElement('button');
      const refreshCap = (equipped: boolean) => {
        cap.textContent = equipped ? 'Federkappe ablegen' : 'Federkappe tragen';
        cap.setAttribute('aria-pressed', String(equipped));
      };
      refreshCap(getGardenRewards().featherEquipped);
      cap.onclick = () => refreshCap(setFeatherCapEquipped(!getGardenRewards().featherEquipped).featherEquipped);
      this.root.querySelector('footer')!.append(cap);
    }
    const buttons = this.root.querySelectorAll<HTMLButtonElement>('[data-world]');
    buttons.forEach((button, i) => button.onclick = () => this.openWorld(this.state.worlds[i]));
    buttons[focus ?? 0].focus();
    const concert = this.root.querySelector<HTMLButtonElement>('.concert');
    if (concert) {
      concert.onclick = () => {
        this.music.play(this.biomes, 3);
        buttons.forEach(button => this.animate(button.querySelector('.garden-land')!, 'celebrate'));
      };
      if (focus === undefined) concert.click();
    }
  }

  private openWorld(world: World) {
    this.world = world;
    const [sky, hills, grass] = albumWorldColours(world.world).map(c => '#' + c.toString(16).padStart(6, '0'));
    this.frame(`${world.world + 1} · ${this.labels[world.world]} · ${world.count}/6`, '<button class="garden-back">Übersicht</button>',
      `<div class="garden-field" style="--sky:${sky};--hills:${hills};--grass:${grass}">
        ${world.pieces.map(p => `<button data-piece="${p.id}" class="${p.earned ? 'earned' : 'empty'}" aria-pressed="false">
          <span class="garden-art">${p.earned ? pieceArt(p.index) : '<span>+</span>'}</span>
          <b>${p.id}${p.earned ? ' · ' + p.name : ''}</b></button>`).join('')}
      </div>`,
      `<span class="garden-hint">Wähle einen Platz und entdecke den Fundweg.</span>
       <button class="garden-play" hidden></button>
       ${world.complete ? `<button class="garden-song" aria-label="Szene wiederholen">${robin} ♫</button>` : ''}`);
    this.root.querySelector<HTMLButtonElement>('.garden-back')!.onclick = () => this.map(world.world);
    const buttons = this.root.querySelectorAll<HTMLButtonElement>('[data-piece]');
    const playButton = this.root.querySelector<HTMLButtonElement>('.garden-play')!;
    const hint = this.root.querySelector<HTMLElement>('.garden-hint')!;
    const clear = () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', 'false'));
      this.root.querySelectorAll('.traveller, .companion').forEach(sprite => sprite.remove());
    };
    buttons.forEach((button, i) => button.onclick = () => {
      clear();
      const p = world.pieces[i];
      button.setAttribute('aria-pressed', 'true');
      playButton.hidden = false;
      playButton.textContent = `${p.id} spielen ▶`;
      playButton.onclick = () => this.play(p.index);
      const reward = bonusHint(p.index);
      hint.textContent = p.earned ? `${p.name} · ${p.hint}` + (reward ? ' · ' + reward : '') : `Erreiche das Zielhaus in ${p.id} für dieses Stück.`;
      this.music.stop();
      if (p.earned) this.react(world, p);
    });
    buttons[0].focus();
    const song = this.root.querySelector<HTMLButtonElement>('.garden-song');
    if (song) {
      song.onclick = () => {
        clear();
        playButton.hidden = true;
        hint.textContent = gardenScenes[world.world];
        this.react(world);
      };
      song.click();
    }
  }

  private animate(element: Element, name: string) {
    element.classList.remove(name);
    // Restart an effect on a second tap, even if its previous run hasn't finished.
    element.getBoundingClientRect();
    element.classList.add(name);
  }

  private react(world: World, selected?: Piece) {
    this.music.play([this.biomes[world.world]], selected ? 3 : 12);
    const field = this.root.querySelector<HTMLElement>('.garden-field')!;
    const art = field.querySelectorAll<HTMLElement>('.garden-art');
    art.forEach((image, slot) => {
      image.classList.remove('celebrate', 'sneeze', 'catch-fruit');
      image.style.setProperty('--delay', selected ? '0s' : `${slot * .23}s`);
      if (!selected || selected.index === world.pieces[slot].index) {
        this.animate(image, world.world === 0 && slot === 0 ? 'sneeze' : 'celebrate');
      }
    });
    const firstFlower = selected?.index === 0 && world.pieces[1].earned;
    if (selected && !firstFlower && selected.index !== 1) return;
    const actor = document.createElement('span');
    actor.className = 'traveller';
    if (world.world === 0) {
      const feed = world.pieces[3].earned;
      actor.innerHTML = apple;
      actor.classList.add(feed ? 'feed' : 'drop');
      if (feed) this.animate(art[3], 'catch-fruit');
      if (firstFlower) this.animate(art[1], 'celebrate');
    } else {
      actor.innerHTML = actors[world.world];
      actor.classList.add(['', 'roll', 'rise', 'slide', 'rain', 'roll', 'slide', 'float', 'slide',
        'rise', 'float', 'rise', 'float', 'orbit', 'float'][world.world]);
    }
    field.append(actor);
    if (!selected) {
      const companion = document.createElement('span');
      companion.innerHTML = companions[world.world];
      companion.className = 'companion ' + ['pollen', 'beetle', 'bubble', 'snow', 'raindrops',
        'squirrel', 'pancakes', 'boat', 'screw', 'geyser', 'song', 'city', 'feather', 'stars', 'lantern'][world.world];
      field.append(companion);
    }
  }
}

/** Short quotes from the same melodies as the levels. No timer or loop survives a page change. */
class GardenMusic {
  private context?: AudioContext;

  play(biomes: Biome[], notes: number) {
    this.stop();
    try {
      const ctx = this.context = new AudioContext();
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
      let at = ctx.currentTime;
      for (const biome of biomes) {
        const tune = BIOME_MUSIC[biome].melody.filter(note => note > 0).slice(0, notes);
        for (const note of tune) {
          const oscillator = ctx.createOscillator(), gain = ctx.createGain();
          oscillator.frequency.value = midiToFreq(note);
          gain.gain.setValueAtTime(0, at);
          gain.gain.linearRampToValueAtTime(.085, at + .015);
          gain.gain.exponentialRampToValueAtTime(.0001, at + .34);
          oscillator.connect(gain).connect(ctx.destination);
          oscillator.start(at);
          oscillator.stop(at + .35);
          at += .15;
        }
      }
    } catch { this.stop(); }
  }

  stop() {
    void this.context?.close().catch(() => {});
    this.context = undefined;
  }
}
