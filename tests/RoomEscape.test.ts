import { afterEach, describe, expect, it, vi } from 'vitest';
import { TouchControls } from '../src/input/touchControls';
import { routeEscape } from '../src/input/escapeRouting';

describe('Escape and room return', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  it('returns from a room before opening the title menu and preserves the run', () => {
    const leaveRoom = vi.fn();
    const leaveChamber = vi.fn();
    const quitToTitle = vi.fn();
    const run = { score: 850, lives: 2, timeLeft: 193 };

    const target = routeEscape([
      { active: true, returnToEntrance: leaveRoom },
      { active: true, returnToEntrance: leaveChamber },
    ], quitToTitle);

    expect(target).toBe('room');
    expect(leaveRoom).toHaveBeenCalledOnce();
    expect(leaveChamber).not.toHaveBeenCalled();
    expect(quitToTitle).not.toHaveBeenCalled();
    expect(run).toEqual({ score: 850, lives: 2, timeLeft: 193 });
  });

  it('returns from the pearl chamber and opens the menu on the next Escape', () => {
    const leaveChamber = vi.fn();
    const quitToTitle = vi.fn();
    let inChamber = true;

    const rooms = () => [{ active: inChamber, returnToEntrance: leaveChamber }];
    expect(routeEscape(rooms(), quitToTitle)).toBe('room');
    expect(leaveChamber).toHaveBeenCalledOnce();
    expect(quitToTitle).not.toHaveBeenCalled();

    inChamber = false;
    expect(routeEscape(rooms(), quitToTitle)).toBe('menu');
    expect(quitToTitle).toHaveBeenCalledOnce();
  });

  it('shows a touch Back control with a matching accessible name only while a room is open', () => {
    const roomBack = vi.fn();
    const controls = new TouchControls({
      audio: vi.fn(), pause: vi.fn(), restart: vi.fn(), menu: vi.fn(), roomBack,
    });
    const container = document.querySelector<HTMLElement>('.room-actions')!;
    const button = container.querySelector<HTMLButtonElement>('button')!;

    expect(container.hidden).toBe(true);
    controls.setRoomBackVisible(true);
    expect(container.hidden).toBe(false);
    expect(button.textContent).toBe('Zurück');
    expect(button.getAttribute('aria-label')).toBe(button.textContent);
    button.click();
    expect(roomBack).toHaveBeenCalledOnce();

    controls.setRoomBackVisible(false);
    button.click();
    expect(roomBack).toHaveBeenCalledOnce();
    controls.destroy();
  });

  it('keeps the visible and accessible context door name synchronized', () => {
    const controls = new TouchControls({
      audio: vi.fn(), pause: vi.fn(), restart: vi.fn(), menu: vi.fn(), roomBack: vi.fn(),
    });
    controls.setContext(true, false, true);
    const door = document.querySelector<HTMLButtonElement>('[data-action="form"]')!;

    expect(door.hidden).toBe(false);
    expect(door.textContent).toBe('Tür');
    expect(door.getAttribute('aria-label')).toBe('Tür');
    controls.destroy();
  });
});
