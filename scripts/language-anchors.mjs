import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { locales, routeLocale } from './locales.mjs';

const root = fileURLToPath(new URL('../src/content/docs/', import.meta.url));
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const localeSlugs = new Set(Object.keys(locales).map(routeLocale));
const aliases = Object.create(null);

function headings(html) {
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '';
  return [...main.matchAll(/<h([2-6])\b[^>]*\bid="([^"]+)"[^>]*>/gi)]
    .map(([, level, id]) => [level, id]);
}

async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await collect(path);
      continue;
    }
    if (!/\.mdx?$/.test(entry.name)) continue;
    const [locale, ...parts] = relative(root, path).split(sep);
    if (!localeSlugs.has(locale) || !parts.length) continue;
    const slug = parts.join('/').replace(/\.mdx?$/, '').replace(/(^|\/)index$/, '');
    const english = await readFile(join(dist, slug, 'index.html'), 'utf8').catch(() => '');
    const localized = await readFile(join(dist, locale, slug, 'index.html'), 'utf8').catch(() => '');
    if (!english || !localized) continue;
    const original = headings(english);
    const translated = headings(localized);
    // Only pair sections when both pages use the same heading structure.
    if (original.length !== translated.length ||
        original.some(([level], index) => translated[index][0] !== level)) continue;
    const pairs = original.flatMap(([, id], index) =>
      id === translated[index][1] ? [] : [[id, translated[index][1]]]);
    if (pairs.length) (aliases[slug.replace(/\/$/, '')] ??= Object.create(null))[locale] = pairs;
  }
}

await collect(root);
await writeFile(join(dist, 'assets', 'language-anchors.json'), JSON.stringify(aliases));
