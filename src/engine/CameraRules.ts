/** Classic forward-only framing, or exploration framing for routes that turn back. */
export function constrainCameraX(scrollX: number, previousX: number, mode?: 'bidirectional', coinGoal?: number, hasSideRoutes = false): number {
  return mode === 'bidirectional' || !!coinGoal || hasSideRoutes ? scrollX : Math.max(scrollX, previousX);
}
