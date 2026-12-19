export function isTouchDevice(): boolean {
  return navigator.maxTouchPoints > 0 || window.matchMedia?.('(pointer: coarse)').matches === true;
}

type Key = 'left' | 'right' | 'up' | 'down' | 'jump' | 'fire';
type Handlers = { audio(): void; pause(paused: boolean): void; restart(): void; menu(): void };
const directions: Key[] = ['left', 'right', 'up', 'down'];

export class TouchControls {
  private root = document.createElement('div');
  private events = new AbortController();
  private held = new Map<number, Key>();
  private taps = new Set<Key>();
  private buttons = new Map<Key, HTMLButtonElement>();
  sprint = false;

  constructor(handlers: Handlers) {
    const { root } = this;
    const signal = this.events.signal;
    root.id = 'touch-controls';
    root.innerHTML = `
      <div class="directions"></div>
      <div class="actions"><button class="sprint" aria-pressed="false">Sprint</button></div>
      <button class="pause" aria-label="Pause">Ⅱ</button>
      <div class="pause-sheet" hidden><div><strong>Pause</strong>
        <button>Weiter</button><button>Neu starten</button><button>Levelwahl</button>
      </div></div>`;
    document.body.append(root);
    const refresh = () => {
      for (const [key, button] of this.buttons) button.classList.toggle('pressed', this.down(key));
    };
    const reset = () => {
      this.held.clear();
      this.taps.clear();
      refresh();
    };
    const labels = { left: 'Links', right: 'Rechts', up: 'Hoch', down: 'Runter', jump: 'Sprung', fire: 'Zauber' };
    const arrows = { left: '←', right: '→', up: '↑', down: '↓' };
    for (const key of Object.keys(labels) as Key[]) {
      const button = document.createElement('button');
      button.dataset.action = key;
      button.setAttribute('aria-label', labels[key]);
      button.textContent = key === 'jump' || key === 'fire' ? labels[key] : arrows[key];
      root.querySelector(directions.includes(key) ? '.directions' : '.actions')!.append(button);
      this.buttons.set(key, button);
      button.onpointerdown = e => {
        if (e.button !== 0) return;
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        this.held.set(e.pointerId, key);
        if (key === 'jump' || key === 'fire') this.taps.add(key);
        refresh();
        handlers.audio();
      };
      button.onpointermove = e => {
        if (!directions.includes(key) || !button.hasPointerCapture(e.pointerId)) return;
        const next = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.dataset.action as Key;
        if (directions.includes(next)) this.held.set(e.pointerId, next);
        else this.held.delete(e.pointerId);
        refresh();
      };
      button.onpointerup = button.onlostpointercapture = e => {
        this.held.delete(e.pointerId);
        refresh();
      };
      button.onpointercancel = e => {
        this.taps.delete(key);
        this.held.delete(e.pointerId);
        refresh();
      };
    }
    const sprint = root.querySelector<HTMLButtonElement>('.sprint')!;
    sprint.onclick = () => {
      this.sprint = !this.sprint;
      sprint.setAttribute('aria-pressed', String(this.sprint));
      handlers.audio();
    };
    const sheet = root.querySelector<HTMLElement>('.pause-sheet')!;
    let paused = false;
    const sync = () => {
      reset();
      const next = !sheet.hidden || window.innerHeight > window.innerWidth || document.hidden;
      if (next !== paused) handlers.pause(paused = next);
    };
    root.querySelector<HTMLButtonElement>('.pause')!.onclick = () => { sheet.hidden = false; sync(); };
    const [resume, restart, menu] = Array.from(sheet.querySelectorAll('button'));
    resume.onclick = () => { sheet.hidden = true; sync(); };
    restart.onclick = () => { sheet.hidden = true; sync(); handlers.restart(); };
    menu.onclick = () => { sheet.hidden = true; sync(); handlers.menu(); };
    root.oncontextmenu = e => e.preventDefault();
    window.addEventListener('blur', reset, { signal });
    window.addEventListener('resize', sync, { signal });
    document.addEventListener('visibilitychange', sync, { signal });
    sync();
  }

  down(key: Key) {
    for (const held of this.held.values()) if (held === key) return true;
    return false;
  }

  // Retain a tap shorter than a Phaser frame for exactly one update.
  read(key: Key) {
    return this.taps.delete(key) || this.down(key);
  }

  destroy() {
    this.events.abort();
    this.root.remove();
  }
}
