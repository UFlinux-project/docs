// Checks the translation catalogs and the navigation before a build starts, because both are
// inputs a build cannot notice: a msgid that never reached the template is a string no
// translator will ever be offered, and a regional variant that stopped inheriting its base
// language renders half of its pages in English without failing anything.
//
// Cloudflare Pages runs `npm run build`, so this runs as `prebuild`, where a failure costs
// seconds rather than a whole build. `scripts/assert-build.mjs` checks the site that comes out
// of the build; this checks what the build was given.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import gettext from 'gettext-parser';
import { captions } from '../src/screenshot-captions.mjs';
import { catalogs, locales, messages, parents } from './locales.mjs';
import { czechRequired } from './localize.mjs';
import { sidebar } from '../sidebar.mjs';

const po = new URL('../po/', import.meta.url);
const content = new URL('../src/content/docs/', import.meta.url);
const template = Object.keys(
  gettext.po.parse(readFileSync(new URL('uflinux-docs.pot', po))).translations['']
).filter(Boolean);

const failures = [];
let problems = 0;
// Twenty is what fits on a screen; the count says whether to look at the rest.
const say = why => { problems += 1; if (failures.length < 20) failures.push(why); };

// Every language the site routes to has a catalog, and every catalog belongs to one.
for (const code of Object.keys(locales)) {
  if (code !== 'en' && !existsSync(new URL(`${code}.po`, po))) say(`${code} is routed and has no catalog`);
}
for (const code of Object.keys(catalogs)) {
  if (!locales[code]) say(`${code}.po is not a language the site routes to`);
}

// A variant is allowed to translate less than its base language — that is what the merge in
// `locales.mjs` is for — but it must not end up thinner than it, over the strings the site
// actually asks for: a catalog also holds strings an older template had, and those drift. The
// base language below is spelled out of the code (`de_CH` → `de`) instead of read from the rule
// under test, so a change to that rule fails here rather than agreeing with itself.
const brief = id => id.replace(/\s+/g, ' ').slice(0, 60);
for (const code of Object.keys(catalogs)) {
  const base = code.split(/[#@_]/)[0];
  if (base === code || !catalogs[base]) continue;
  const thinner = template.filter(id => catalogs[base][id] && !messages[code][id]);
  if (thinner.length) {
    say(`${code} holds ${thinner.length} fewer strings than ${base} does, among them "${brief(thinner[0])}"`);
  }
}
// And the rule has to point at a catalog that exists: a parent that was renamed away inherits
// nothing, and says nothing about it.
for (const [code, parent] of Object.entries(parents)) {
  if (parent && !catalogs[parent]) say(`${code} inherits from ${parent}, which has no catalog`);
}

// Coverage is a floor, not a target: a thin catalog is a page that falls back to English, and the
// site says so out loud, but a catalog that lost most of its text is an accident. The floor sits
// below the fullest catalog rather than at an absolute share, because a page written in English
// grows the template and lowers every catalog's share by the same amount, and the machine-made
// catalogs are refreshed out of band — a documentation push is expected to run ahead of them for a
// while. What must not happen is a catalog falling far behind the one that knows the most.
const coverage = code => template.filter(id => messages[code]?.[id]).length / template.length;
const fullest = Math.max(...Object.keys(catalogs).map(coverage));
for (const code of Object.keys(locales).filter(code => code !== 'en' && catalogs[code])) {
  const ratio = coverage(code);
  if (ratio < fullest - 0.25) {
    say(`${code} covers ${(ratio * 100).toFixed(1)}% of the ${template.length} template strings, `
      + `${((fullest - ratio) * 100).toFixed(1)} points behind the fullest catalog`);
  }
}
// Czech is the one language this repository writes by hand, and it writes it in two places: the
// interface wording of its own components, sidebar labels and captions, and the prose of the pages
// under `src/content/docs/cs/`. Those two together are what a Czech reader sees, so they are what
// the Czech catalog is held to — see `czechRequired()`.
const absent = [...czechRequired()].filter(id => !catalogs.cs?.[id]);
if (absent.length) {
  say(`cs is missing ${absent.length} catalog strings, among them "${brief(absent[0])}"`);
}

// A caption is a msgid like any other, and nothing extracts it from a `.astro` file: the list
// in `src/screenshot-captions.mjs` has to reach the template by hand, or no translation of it
// can ever exist and every picture keeps its English alt text.
const untranslated = Object.values(captions).flat()
  .flatMap(([english]) => (template.includes(english) ? [] : [english]));
if (untranslated.length) {
  say(`${untranslated.length} screenshot captions are not in the template, among them "${brief(untranslated[0])}"`
    + ' — run `node scripts/localize.mjs --extract`');
}

// The navigation is written by hand, so a page can exist and be unreachable, or be listed and
// have no source. Both look like a design decision until somebody clicks.
const listed = [];
(function walk(items) {
  for (const item of items) {
    if (item.items) walk(item.items);
    else if (item.slug) listed.push(item.slug);
  }
})(sidebar);
const hasPage = slug => existsSync(new URL(`${slug}.mdx`, content))
  || existsSync(new URL(`${slug}.md`, content))
  || existsSync(new URL(`${slug}/index.mdx`, content));
const unlisted = ['404'];
// A locale's copy of a page is generated from the English source, in a directory named after
// the language tag the route serves (`zh-hans-cn`), not after the catalog code (`zh_CN`).
const routeTags = new Set(Object.values(locales).map(locale => locale.tag.toLowerCase()));
for (const slug of listed) {
  if (!hasPage(slug) && slug !== 'index') say(`the sidebar lists ${slug} and no source page holds it`);
}
const written = [];
(function walk(directory) {
  for (const entry of readdirSync(new URL(directory, content), { withFileTypes: true })) {
    const where = `${directory}${entry.name}`;
    // A locale's copy of a page is generated from this tree, so only the English source is
    // the thing the navigation is supposed to reach.
    if (entry.isDirectory()) { if (!routeTags.has(entry.name) || directory !== '') walk(`${where}/`); }
    else if (/\.mdx?$/.test(entry.name)) written.push(where.replace(/\.mdx?$/, ''));
  }
})('');
for (const slug of written) {
  const route = slug.replace(/\/index$/, '');
  if (!listed.includes(route) && !unlisted.includes(route) && !routeTags.has(route.split('/')[0])) {
    say(`${slug} is a page and nothing links to it from the sidebar`);
  }
}

if (failures.length) {
  process.stderr.write(`assert-catalog: ${problems} problem(s)\n  ${failures.join('\n  ')}\n`);
  process.exit(1);
}
process.stdout.write(`assert-catalog: ${template.length} strings in ${Object.keys(catalogs).length} catalogs, `
  + `${listed.length} sidebar entries, every one reachable.\n`);
