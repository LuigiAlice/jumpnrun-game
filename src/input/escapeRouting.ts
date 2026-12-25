export interface EscapeRoom {
  active: boolean;
  returnToEntrance(): void;
}

/** Close the first active room and tell the caller to keep the menu closed. */
export function returnFromEscapeRoom(rooms: readonly EscapeRoom[]): boolean {
  const room = rooms.find(candidate => candidate.active);
  if (!room) return false;
  room.returnToEntrance();
  return true;
}

/** Escape prioritizes a room exit. A later Escape can then open the menu. */
export function routeEscape(rooms: readonly EscapeRoom[], openMenu: () => void): 'room' | 'menu' {
  if (returnFromEscapeRoom(rooms)) return 'room';
  openMenu();
  return 'menu';
}
