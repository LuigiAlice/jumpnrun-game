import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { CLOCK_CORNICE } from '../src/engine/ClockCornice';
import { PHYSICS } from '../src/config';

const read = (file: string) => readFileSync(file, 'utf8');
const spec = read('docs/release/SPEC.md');
const mechanics = read('docs/release/MECHANICS.md');
const discoveries = read('docs/SIDE_DISCOVERIES.md');
const biomes = [...new Set(ALL_LEVELS.map(level => level.biome))];

describe('Projektdokumentation', () => {
  it('verlinkt nur Dateien, die auch nach einem Checkout vorhanden sind', () => {
    // In einem Quellarchiv ohne Git lassen sich nur vorhandene Dateien prüfen.
    const tracked = existsSync('.git')
      ? new Set(execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8', maxBuffer: 8e6 }).split('\0'))
      : undefined;
    const pages = tracked ? [...tracked].filter(file => file.endsWith('.md')) : [
      'AGENTS.md', 'scripts/playtest/README.md',
      ...readdirSync('docs', { recursive: true }).filter(file => file.endsWith('.md')).map(file => join('docs', file)),
    ];
    const missing: string[] = [];
    for (const page of pages) {
      for (const [, href] of read(page).matchAll(/\]\(([^)#\s]+)/g)) {
        if (/^[a-z]+:|^\/\//i.test(href)) continue;
        const target = normalize(join(dirname(page), decodeURIComponent(href))).replaceAll('\\', '/');
        if (!existsSync(target) || (tracked && !tracked.has(target))) missing.push(`${page} → ${target}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('verwendet den Spieltitel aus dem Browser und die aktuellen Figuren', () => {
    const title = read('index.html').match(/<title>([^<]+)<\/title>/)?.[1];
    expect(title).toBeTruthy();
    for (const page of [spec, mechanics, read('docs/GAMEDESIGN.md')]) {
      expect(page).toContain(title);
      expect(page).not.toMatch(/\bMario\b|Jump & Run Abenteuer|Feuerblume|\b(?:goomba|koopa|piranha)\b/i);
    }
    for (const item of ['Erdbeere', 'Zauberstab', 'Sternenstaub', 'Schmetterling']) {
      expect(mechanics).toContain(item);
    }
  });

  it('dokumentiert die Standardphysik', () => {
    expect(mechanics).toContain(`${PHYSICS.HORIZONTAL_SPEED} px/s`);
    expect(mechanics).toContain(`${PHYSICS.GRAVITY} px/s²`);
  });

  it('ordnet jeder Welt die richtigen Level-IDs zu', () => {
    expect(spec).toContain(`${ALL_LEVELS.length} Level in ${biomes.length} Welten`);
    const rows = [...spec.matchAll(/^\| (\d+) \| ([\w-]+) \| (\d+)-(\d+) \|/gm)];
    expect(rows.map(row => row.slice(1))).toEqual(biomes.map((biome, index) => {
      const levels = ALL_LEVELS.filter(level => level.biome === biome);
      expect(levels).toHaveLength(6);
      return [String(index + 1), biome, String(levels[0].id), String(levels[5].id)];
    }));
  });

  it('führt jeden Fundweg genau einmal in Kampagnenreihenfolge auf', () => {
    const listed = [...discoveries.matchAll(/^\| (\d+-\d+) \| [^|]+ \| [^|]+ \|$/gm)].map(row => row[1]);
    expect(listed).toEqual(ALL_LEVELS.map(({ id }) => `${Math.ceil(id / 6)}-${(id - 1) % 6 + 1}`));
  });

  it('nennt für 11-1 die erforderliche Anzahl an Landungen', () => {
    const clock = discoveries.split('\n').find(line => line.startsWith('| 11-1 |'));
    expect(clock).toContain(` ${CLOCK_CORNICE.length} Absätzen der Uhrengalerie`);
  });
});
