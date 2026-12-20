// How well do the authored Czech pages mirror their English source? A Czech page is a page, not
// a translation unit, and it is allowed to be written as its own text — but `czechPairing()` in
// `localize.mjs` can only lift Czech prose out of a pair that holds the same runs in the same
// order, so a page that drifts is a page whose catalog entries have to be written by hand. This
// prints the drift; it never fails, because drift is a choice, not an error.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { segments } from './localize.mjs';
import { locales } from './locales.mjs';

const tags = new Set(Object.values(locales).map(locale => locale.tag.toLowerCase()));
const root = fileURLToPath(new URL('../src/content/docs/', import.meta.url));
function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const where = join(directory, entry.name);
    if (!entry.isDirectory()) return /\.mdx?$/.test(entry.name) ? [where] : [];
    const top = relative(root, where).split(sep)[0];
    if (top === 'cs' || tags.has(top)) return [];
    return walk(where);
  });
}
const shape = items => items.map(item => (item.yaml ? 'y' : item.heading ? 'h' : 't')).join('');
let bad = 0;
for (const path of walk(root)) {
  const twin = join(root, 'cs', relative(root, path));
  if (!existsSync(twin)) { console.log('NO CS  ', relative(root, path)); continue; }
  const en = segments(readFileSync(path, 'utf8'));
  const cs = segments(readFileSync(twin, 'utf8'));
  if (en.length !== cs.length) { bad += 1; console.log('COUNT  ', relative(root, path), en.length, cs.length); continue; }
  if (shape(en) !== shape(cs)) { bad += 1; console.log('SHAPE  ', relative(root, path)); }
}
console.log(`page-pairs: ${bad} authored Czech pages do not hold the same runs as their English source.`);
