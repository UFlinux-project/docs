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
import { locales, messages, routeLocale } from './locales.mjs';

const root = fileURLToPath(new URL('../src/content/docs/', import.meta.url));
const parser = unified().use(parse).use(frontmatter).use(gfm).use(mdx);
const marker = '{/* Generated from gettext. Edit the PO catalog. */}';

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

export function generateDocs() {
  writeFileSync(new URL('../src/.generated-translations.json', import.meta.url), JSON.stringify(messages));
  for (const code of Object.keys(locales)) {
    if (code === 'en' || code === 'cs') continue;
    const directory = join(root, routeLocale(code));
    try {
      for (const path of files(directory)) {
        if (readFileSync(path, 'utf8').includes(marker)) rmSync(path);
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    const catalog = messages[code] ?? {};
    for (const { path, content, items } of sources) {
      if (!items.length || items.some(item => !Object.hasOwn(catalog, item.text))) continue;
      const edits = items.filter(item => item.text !== catalog[item.text]).map(item => ({
        ...item,
        value: item.yaml ? JSON.stringify(catalog[item.text]) + item.lineBreak
          : catalog[item.text].replace(/[\\`*_{}<>[\]#|!]/g, '\\$&').replace(/\r?\n/g, ' '),
      }));
      for (const heading of new Set(items.flatMap(item =>
        item.heading && item.text !== catalog[item.text] ? [item.heading] : []))) {
        edits.push({ from: heading.offset, to: heading.offset, value: `<a id="${heading.anchor}" />\n\n` });
      }
      let output = content;
      for (const { from, to, value } of edits.sort((a, b) => b.from - a.from)) {
        output = output.slice(0, from) + value + output.slice(to);
      }
      // A generated page lives one directory deeper while using the original imports.
      output = output.replace(/^(import .+? from ['"])(\.\.?\/)/gm, '$1../$2');
      const target = join(directory, relative(root, path));
      if (existsSync(target)) continue;
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(join(directory, '.gitignore'), '*\n');
      const end = output.indexOf('\n---', 4);
      // Generated pages are edited through their source catalog on GitHub.
      const editUrl = 'https://github.com/UFlinux-project/docs/edit/main/po/' + encodeURIComponent(code) + '.po';
      const frontmatter = output.slice(0, end);
      const catalogLink = /\neditUrl:/.test(frontmatter) ? '' : '\neditUrl: ' + JSON.stringify(editUrl);
      writeFileSync(target, end < 0 ? marker + '\n' + output
        : frontmatter + catalogLink + '\n---\n\n' + marker + output.slice(end + 4));
    }
  }
}

function extract() {
  const entries = new Map(sources.flatMap(({ items }) => items.map(({ text }) => [text, ''])));
  function navigation(items) {
    for (const item of items) {
      entries.set(item.label, item.translations?.cs ?? '');
      if (item.items) navigation(item.items);
    }
  }
  navigation(sidebar);
  const uiSources = ['Header', 'Footer', 'DocsHub', 'PageTitle', 'ThemeSelect', 'Screenshot']
    .map(component => `components/${component}.astro`);
  uiSources.push('pages/[...locale]/languages.astro');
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
