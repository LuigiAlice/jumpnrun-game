/** Tracks the browser's modifier state even when Shift was held before the scene started. */
export class SprintKeyboard {
  private readonly events = new window.AbortController();
  private shiftDown: boolean | undefined;

  constructor(canvas: HTMLCanvasElement) {
    const { signal } = this.events;
    const rememberShift = (event: KeyboardEvent) => { this.shiftDown = event.shiftKey; };
    const release = () => { this.shiftDown = false; };

    // Capture the modifier even if another element handles the event.
    window.addEventListener('keydown', rememberShift, { capture: true, signal });
    window.addEventListener('keyup', rememberShift, { capture: true, signal });
    window.addEventListener('blur', release, { signal });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) release();
    }, { signal });

    // Phaser receives the event first. Shift+arrow otherwise selects page content.
    window.addEventListener('keydown', event => {
      if (document.activeElement !== canvas || !event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault();
    }, { signal });
  }

  /** Undefined until a browser event arrives, allowing scripted Phaser input in playtests. */
  get isDown(): boolean | undefined { return this.shiftDown; }

  destroy(): void { this.events.abort(); }
}
