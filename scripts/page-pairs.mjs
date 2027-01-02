// How well do the authored Czech pages mirror their English source? A Czech page is a page, not
// a translation unit, and it is allowed to be written as its own text — but `czechPairing()` in
// `localize.mjs` can only lift Czech prose out of a pair that holds the same runs in the same
// order, so a page that drifts is a page whose catalog entries have to be written by hand. This
// prints the drift; it never fails, because drift is a choice, not an error. A guide listed in
// `englishOnly` is not drift: it has no Czech page by decision, in any locale.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { englishOnly, segments, shape } from './localize.mjs';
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
let bad = 0;
for (const path of walk(root)) {
  const slug = relative(root, path).replace(/\.mdx?$/, '').split(sep).join('/')
    .replace(/(^|\/)index$/, '').replace(/\/$/, '');
  if (englishOnly.has(slug)) continue;
  const twin = join(root, 'cs', relative(root, path));
  const where = relative(root, path);
  if (!existsSync(twin)) { bad += 1; console.log('NO CS  ', where); continue; }
  const en = segments(readFileSync(path, 'utf8'));
  const cs = segments(readFileSync(twin, 'utf8'));
  if (en.length !== cs.length) { bad += 1; console.log('COUNT  ', where, en.length, cs.length); continue; }
  if (shape(en) !== shape(cs)) { bad += 1; console.log('SHAPE  ', where); }
}
console.log(`page-pairs: ${bad} authored Czech pages do not hold the same runs as their English source.`);
