import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import gettext from 'gettext-parser';
import Slugger from 'github-slugger';
import frontmatter from 'remark-frontmatter';
import gfm from 'remark-gfm';
import mdx from 'remark-mdx';
import parse from 'remark-parse';
import { unified } from 'unified';
import { isScalar, parseDocument, visit as visitYaml } from 'yaml';
import { sidebar } from '../sidebar.mjs';
import { captions } from '../src/screenshot-captions.mjs';
import { locales, messages, routeLocale } from './locales.mjs';

const root = fileURLToPath(new URL('../src/content/docs/', import.meta.url));
const parser = unified().use(parse).use(frontmatter).use(gfm).use(mdx);
const marker = '{/* Generated from gettext. Edit the PO catalog. */}';
// Written under the marker when a catalog holds only part of a page: the page is generated,
// marked in the build, and the notice below it says which language is missing.
const incomplete = '{/* Untranslated segments: the page shows the English source for those. */}';

function files(directory) {
  return readdirSync(directory, { withFileTypes: true })
    .flatMap(file => file.isDirectory() ? files(join(directory, file.name)) : join(directory, file.name));
}

function segments(text) {
  const tree = parser.parse(text);
  const items = [];
  const slugger = new Slugger();
  function visit(node, heading) {
    if (node.type === 'heading') {
      const stringify = part => part.value ?? part.children?.map(stringify).join('') ?? '';
      heading = { anchor: slugger.slug(stringify(node)), offset: node.position.start.offset };
    }
    if (node.type === 'text') {
      const from = node.position.start.offset;
      const to = node.position.end.offset;
      if (/\p{L}/u.test(node.value)) items.push({ from, to, text: node.value, heading });
    }
    for (const child of node.children ?? []) visit(child, heading);
  }
  visit(tree);
  const frontmatter = tree.children[0];
  if (frontmatter?.type === 'yaml') {
    const start = text.indexOf('\n', frontmatter.position.start.offset) + 1;
    const end = text.lastIndexOf('\n', frontmatter.position.end.offset - 1) + 1;
    const document = parseDocument(text.slice(start, end));
    if (document.errors.length) throw document.errors[0];
    const translatableKeys = new Set(['title', 'description', 'tagline', 'text']);
    visitYaml(document, {
      Pair(_, { key, value }) {
        if (!isScalar(key) || !translatableKeys.has(key.value) || !isScalar(value)
          || typeof value.value !== 'string' || !/\p{L}/u.test(value.value)) return;
        const from = start + value.range[0];
        const to = start + value.range[1];
        const lineBreak = text.slice(from, to).match(/\r?\n$/)?.[0] ?? '';
        items.push({ from, to, text: value.value, yaml: true, lineBreak });
      },
    });
  }
  return items;
}

const localeFolders = new Set(Object.keys(locales).map(routeLocale));
const sources = files(root).filter(path => /\.mdx?$/.test(path)
  && !localeFolders.has(relative(root, path).split(sep)[0])).map(path => {
  const content = readFileSync(path, 'utf8');
  return { path, content, items: segments(content) };
});

/** The collection slug of a source file: its path without the extension, `index` folded away. */
function sourceSlug(path) {
  const slug = relative(root, path).replace(/\.mdx?$/, '').split(sep).join('/');
  return slug === 'index' || slug.endsWith('/index') ? slug.slice(0, -'index'.length).replace(/\/$/, '') : slug;
}

/**
 * Which locales hold a complete translation of each page, written for the build to read:
 * `src/head-middleware.ts` marks an incomplete page `noindex` and shows the fallback notice,
 * the sitemap filter leaves those URLs out, and `scripts/assert-build.mjs` checks the built
 * site agrees. A page is `partial` when its catalog holds some but not all of its segments,
 * and absent from both lists when the locale has no page at all and Starlight serves the
 * English entry under the locale's URL.
 */
export function generateDocs() {
  writeFileSync(new URL('../src/.generated-translations.json', import.meta.url), JSON.stringify(messages));
  /** @type {Record<string, { full: string[], partial: string[] }>} */
  const states = {};
  const state = slug => states[slug] ??= { full: [], partial: [] };
  for (const { path } of sources) state(sourceSlug(path)).full.push('en');

  for (const code of Object.keys(locales)) {
    if (code === 'en') continue;
    const directory = join(root, routeLocale(code));
    // Czech pages are authored, not generated; the catalog only carries interface text.
    if (code === 'cs') {
      for (const { path } of sources) {
        if (existsSync(join(directory, relative(root, path)))) state(sourceSlug(path)).full.push(code);
      }
      continue;
    }
    try {
      for (const path of files(directory)) {
        if (readFileSync(path, 'utf8').includes(marker)) rmSync(path);
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    const catalog = messages[code] ?? {};
    for (const { path, content, items } of sources) {
      const slug = sourceSlug(path);
      const target = join(directory, relative(root, path));
      // An authored page for this locale wins and is complete by definition.
      if (existsSync(target)) {
        state(slug).full.push(code);
        continue;
      }
      // Translate what the catalog holds and fall back per segment. A page whose catalog
      // holds nothing at all is left to Starlight's own fallback, which the build marks the
      // same way; a page with no text to translate needs no page of its own either.
      const missing = items.filter(item => !Object.hasOwn(catalog, item.text));
      if (!items.length) {
        state(slug).full.push(code);
        continue;
      }
      if (missing.length === items.length) continue;
      const translated = items.filter(item => Object.hasOwn(catalog, item.text)
        && item.text !== catalog[item.text]);
      const edits = translated.map(item => ({
        ...item,
        value: item.yaml ? JSON.stringify(catalog[item.text]) + item.lineBreak
          : catalog[item.text].replace(/[\\`*_{}<>[\]#|!]/g, '\\$&').replace(/\r?\n/g, ' '),
      }));
      for (const heading of new Set(translated.flatMap(item =>
        item.heading ? [item.heading] : []))) {
        edits.push({ from: heading.offset, to: heading.offset, value: `<a id="${heading.anchor}" />\n\n` });
      }
      let output = content;
      for (const { from, to, value } of edits.sort((a, b) => b.from - a.from)) {
        output = output.slice(0, from) + value + output.slice(to);
      }
      // A generated page lives one directory deeper while using the original imports.
      output = output.replace(/^(import .+? from ['"])(\.\.?\/)/gm, '$1../$2');
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(join(directory, '.gitignore'), '*\n');
      const end = output.indexOf('\n---', 4);
      // Generated pages are edited through their source catalog on GitHub.
      const editUrl = 'https://github.com/UFlinux-project/docs/edit/main/po/' + encodeURIComponent(code) + '.po';
      const frontmatter = output.slice(0, end);
      const catalogLink = /\neditUrl:/.test(frontmatter) ? '' : '\neditUrl: ' + JSON.stringify(editUrl);
      const notice = missing.length ? incomplete + '\n' : '';
      writeFileSync(target, end < 0 ? marker + '\n' + output
        : frontmatter + catalogLink + '\n---\n\n' + marker + '\n' + notice + output.slice(end + 4));
      state(slug)[missing.length ? 'partial' : 'full'].push(code);
    }
  }
  writeFileSync(new URL('../src/.generated-routes.json', import.meta.url), JSON.stringify(states));
}

function extract() {
  const entries = new Map(sources.flatMap(({ items }) => items.map(({ text }) => [text, ''])));
  // A sidebar label is a msgid like any other: the template carries the English text, every
  // locale's own wording comes from its catalog, and the Czech the sidebar authors is the
  // only translation this repository can write down. `localizeSidebar()` in astro.config.mjs
  // resolves the three in that order, so a label reads in the page's language wherever a
  // catalog holds one and in English wherever none does.
  function navigation(items) {
    for (const item of items) {
      entries.set(item.label, item.translations?.cs ?? '');
      if (item.items) navigation(item.items);
    }
  }
  navigation(sidebar);
  // Screenshot captions are authored as source text with their Czech beside them.
  for (const pairs of Object.values(captions)) {
    for (const [english, czech] of pairs) entries.set(english, czech);
  }
  const uiSources = ['Header', 'Footer', 'DocsHub', 'PageTitle', 'ThemeSelect', 'Screenshot',
    'ScreenshotPlaceholder', 'TranslationNotice', 'UpstreamSource'].map(component => `components/${component}.astro`);
  uiSources.push('pages/[...locale]/languages.astro', 'head-middleware.ts');
  for (const file of uiSources) {
    const source = readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
    for (const match of source.matchAll(/(?:cs\s*\?\s*'([^']*)'\s*:\s*'([^']*)'|translate\('([^']*)',\s*'([^']*)'\))/g)) {
      const english = match[2] ?? match[3];
      const czech = match[1] ?? match[4];
      if (english && /\p{L}/u.test(english)) entries.set(english, czech);
    }
  }
  function save(filename, language) {
    const strings = new Map([['', { msgid: '', msgstr: [''] }]]);
    for (const [msgid, cs] of [...entries].sort(([a],[b]) => a.localeCompare(b))) {
      strings.set(msgid, { msgid, msgstr: [language ? cs : ''] });
    }
    const data = gettext.po.compile({
      charset: 'utf-8',
      headers: {
        'Project-Id-Version': 'uflinux-docs',
        'Content-Type': 'text/plain; charset=UTF-8',
        ...(language ? { Language: language, 'Language-Team': 'Czech', 'Last-Translator': 'UFLinux contributors',
          'PO-Revision-Date': '2026-12-15 00:00+0000', 'MIME-Version': '1.0', 'Content-Transfer-Encoding': '8bit' } : {}),
      },
      translations: { '': Object.fromEntries(strings) },
    });
    writeFileSync(new URL(`../po/${filename}`, import.meta.url), data);
  }
  save('uflinux-docs.pot');
  if (process.argv.includes('--import-czech')) save('cs.po', 'cs');
}
if (process.argv.includes('--extract')) extract();
