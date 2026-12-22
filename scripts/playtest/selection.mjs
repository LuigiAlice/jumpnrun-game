// Pure level-selection parsing for the offline play probes (no side effects).

export const PROBE_MODES = ['starts', 'discoveries', 'journey', 'forms', 'setpieces', 'moments'];

/**
 * Parse a selection like "1-90", "3,7-9" for a probe mode.
 * Throws on malformed ranges, unknown modes and selections with no
 * testable level (the boss aftermath has its own probe).
 */
export function parseLevelSelection(selection, mode = 'starts') {
  if (!PROBE_MODES.includes(mode)) throw Error('Modus muss starts, discoveries, journey, forms, setpieces oder moments sein');
  const ids = String(selection).split(',').flatMap(part => {
    const match = /^(\d+)(?:-(\d+))?$/.exec(part);
    const first = Number(match?.[1]);
    const last = Number(match?.[2] ?? first);
    if (!match || first < 1 || last < first || last > 90) throw Error('Ungültige Levelauswahl: ' + part);
    return Array.from({ length: last - first + 1 }, (_, i) => first + i);
  }).filter(id => mode === 'starts' || mode === 'moments' || id !== 90);
  if (!ids.length) throw Error('Keine prüfbaren Level für ' + mode);
  return ids;
}
