export function isTouchDevice(): boolean {
  return navigator.maxTouchPoints > 0 || window.matchMedia?.('(pointer: coarse)').matches === true;
}

type Key = 'left' | 'right' | 'jump' | 'fire' | 'enter' | 'climbUp' | 'climbDown' | 'form';
type Handlers = {
  audio(): void;
  pause(paused: boolean): void;
  restart(): void;
  menu(): void;
  roomBack(): void;
};
const directions: Key[] = ['left', 'right'];
const contextKeys: Key[] = ['enter', 'climbUp', 'climbDown', 'form'];

export class TouchControls {
  private root = document.createElement('div');
  private readonly roomActions: HTMLElement;
  private events = new AbortController();
  private held = new Map<number, Key>();
  private taps = new Set<Key>();
  private buttons = new Map<Key, HTMLButtonElement>();
  private context = { pipe: false, vine: false, form: false };
  sprint = false;

  private refresh() {
    for (const [key, button] of this.buttons) button.classList.toggle('pressed', this.down(key));
  }

  constructor(handlers: Handlers) {
    const { root } = this;
    const signal = this.events.signal;
    root.id = 'touch-controls';
    root.innerHTML = `
      <div class="directions"></div>
      <div class="actions"><button class="sprint" aria-pressed="false">Sprint</button></div>
      <div class="context-actions" hidden></div>
      <div class="room-actions" hidden><button type="button" aria-label="Zurück">Zurück</button></div>
      <button class="pause" aria-label="Pause">Ⅱ</button>
      <div class="pause-sheet" hidden><div><strong>Pause</strong>
        <button>Weiter</button><button>Neu starten</button><button>Levelwahl</button>
      </div></div>`;
    document.body.append(root);
    const refresh = () => this.refresh();
    const reset = () => {
      this.held.clear();
      this.taps.clear();
      refresh();
    };
    const labels: Record<Key, string> = {
      left: 'Links', right: 'Rechts', jump: 'Sprung', fire: 'Zauber',
      enter: 'Hinein', climbUp: 'Hochklettern', climbDown: 'Absteigen', form: 'Tür'
    };
    const arrows: Partial<Record<Key, string>> = { left: '←', right: '→', climbUp: '↑', climbDown: '↓' };
    for (const key of Object.keys(labels) as Key[]) {
      const button = document.createElement('button');
      button.dataset.action = key;
      button.setAttribute('aria-label', labels[key]);
      button.textContent = arrows[key] ?? labels[key];
      button.hidden = contextKeys.includes(key);
      root.querySelector(directions.includes(key) ? '.directions' : contextKeys.includes(key) ? '.context-actions' : '.actions')!.append(button);
      this.buttons.set(key, button);
      button.onpointerdown = e => {
        if (e.button !== 0) return;
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        this.held.set(e.pointerId, key);
        if (key === 'jump' || key === 'fire' || key === 'enter' || key === 'form') this.taps.add(key);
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
    this.roomActions = root.querySelector<HTMLElement>('.room-actions')!;
    this.roomActions.querySelector('button')!.onclick = () => {
      if (!this.roomActions.hidden) handlers.roomBack();
    };
    root.oncontextmenu = e => e.preventDefault();
    window.addEventListener('blur', reset, { signal });
    window.addEventListener('resize', sync, { signal });
    document.addEventListener('visibilitychange', sync, { signal });
    sync();
  }

  setContext(pipe: boolean, vine: boolean, form = false) {
    if (this.context.pipe === pipe && this.context.vine === vine && this.context.form === form) return;
    this.context = { pipe, vine, form };
    this.root.querySelector<HTMLElement>('.context-actions')!.hidden = !pipe && !vine && !form;
    for (const key of contextKeys) {
      const visible = key === 'enter' ? pipe : key === 'form' ? form : vine;
      this.buttons.get(key)!.hidden = !visible;
      if (!visible) {
        this.taps.delete(key);
        for (const [pointer, held] of this.held) if (held === key) this.held.delete(pointer);
      }
    }
    this.refresh();
  }

  setRoomBackVisible(visible: boolean) {
    if (this.roomActions.hidden === visible) this.roomActions.hidden = !visible;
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
