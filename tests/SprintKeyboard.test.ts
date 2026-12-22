import { afterEach, describe, expect, it } from 'vitest';
import { SprintKeyboard } from '../src/input/SprintKeyboard';

describe('Sprint keyboard', () => {
  let keyboard: SprintKeyboard | undefined;
  let canvas: HTMLCanvasElement;

  const setup = () => {
    canvas = document.createElement('canvas');
    canvas.tabIndex = 0;
    document.body.append(canvas);
    canvas.focus();
    return keyboard = new SprintKeyboard(canvas);
  };
  const key = (type: 'keydown' | 'keyup', name: string, shiftKey: boolean, options = {}) => {
    const event = new KeyboardEvent(type, { key: name, shiftKey, bubbles: true, cancelable: true, ...options });
    canvas.dispatchEvent(event);
    return event;
  };

  afterEach(() => {
    keyboard?.destroy();
    keyboard = undefined;
    canvas?.remove();
  });

  it('recognizes Shift already held when the scene starts', () => {
    const input = setup();
    expect(input.isDown).toBeUndefined();
    key('keydown', 'ArrowRight', true);
    expect(input.isDown).toBe(true);
    key('keyup', 'Shift', false);
    expect(input.isDown).toBe(false);
  });

  it('updates while moving and retains Shift when the other Shift key is still held', () => {
    const input = setup();
    key('keydown', 'ArrowLeft', false);
    key('keydown', 'Shift', true, { code: 'ShiftLeft' });
    expect(input.isDown).toBe(true);
    key('keyup', 'Shift', true, { code: 'ShiftLeft' });
    expect(input.isDown).toBe(true);
    key('keyup', 'Shift', false, { code: 'ShiftRight' });
    expect(input.isDown).toBe(false);
  });

  it('releases sprint on blur and removes listeners on shutdown', () => {
    const input = setup();
    key('keydown', 'Shift', true);
    window.dispatchEvent(new Event('blur'));
    expect(input.isDown).toBe(false);
    input.destroy();
    key('keydown', 'ArrowRight', true);
    expect(input.isDown).toBe(false);
  });

  it('prevents Shift+arrows from selecting the page only while the canvas is focused', () => {
    setup();
    expect(key('keydown', 'ArrowRight', true).defaultPrevented).toBe(true);
    expect(key('keydown', 'ArrowRight', true, { ctrlKey: true }).defaultPrevented).toBe(false);
    const button = document.createElement('button');
    document.body.append(button);
    button.focus();
    expect(key('keydown', 'ArrowRight', true).defaultPrevented).toBe(false);
    button.remove();
  });
});
