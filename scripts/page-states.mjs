// Which language owns which page, as `generateDocs()` recorded it.
//
// The build asks this before publishing any URL: a page whose catalog holds every segment is
// indexable and lists its siblings as alternates, and one that falls back to the English
// source, in whole or in part, is marked instead. `astro.config.mjs` asks it for the sitemap,
// `src/localization.ts` for the page being rendered, and `scripts/assert-build.mjs` for the
// site that came out of the build, so the three cannot disagree.
//
// The files are read on first use rather than at import: `astro.config.mjs` imports this
// module and writes the one it reads a few lines later. They are read with `readFileSync`
// rather than imported, because the prerendered pages run from a bundle under `dist/`, where
// neither file sits beside the code that wants it; the project root is the second place to
// look, and the build always runs from there.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** The route prefix each catalog code serves; English serves the empty prefix. */
let codes;
let pages;

/** A build record, from beside this module or from the project the build is running in. */
function read(record) {
  const places = [new URL(record, new URL('../', import.meta.url)),
    new URL(record, pathToFileURL(`${process.cwd()}/`))];
  for (const [index, where] of places.entries()) {
    try {
      return JSON.parse(readFileSync(where, 'utf8'));
    } catch (error) {
      if (index === places.length - 1 || error.code !== 'ENOENT') throw error;
    }
  }
  return null;
}

/** Every language the site serves, by catalog code. */
export const registry = read('po/locales.json');

codes = new Map(Object.entries(registry)
  .map(([code, locale]) => [code === 'en' ? '' : locale.tag.toLowerCase(), code]));

function states() {
  pages ??= read('src/.generated-routes.json');
  return pages;
}

/** Split a site path or a collection route id into the language it serves and the page slug. */
export function resolve(path) {
  const parts = String(path).split('/').filter(Boolean).map(part => decodeURIComponent(part));
  if (parts.at(-1) === 'index') parts.pop();
  const code = codes.get(parts[0]?.toLowerCase() ?? '');
  return { code: code ?? 'en', slug: (code === undefined ? parts : parts.slice(1)).join('/') };
}

/** Whether the build was ever asked to translate this page, as opposed to one it draws itself. */
export function knownPage(slug) {
  return Object.hasOwn(states(), slug);
}

/**
 * Whether a language's copy of a page holds all of its text. `partial` means the page exists
 * and some of its text still comes from the English source; `fallback` means the language has
 * no page of its own and Starlight serves the English entry under its URL. A page no catalog
 * was asked about counts as complete.
 */
export function statusOf(code, slug) {
  const state = states()[slug];
  if (!state || code === 'en') return 'full';
  if (state.full.includes(code)) return 'full';
  return state.partial.includes(code) ? 'partial' : 'fallback';
}

/** The codes whose copy of a page holds every segment; empty for a page nothing was asked about. */
export function fullLocales(slug) {
  return states()[slug]?.full ?? [];
}

/** Whether the page a site path serves can be indexed. */
export function indexable(path) {
  const { code, slug } = resolve(path);
  return statusOf(code, slug) === 'full';
}
