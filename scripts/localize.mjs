import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import gettext from 'gettext-parser';
import Slugger from 'github-slugger';
import frontmatter from 'remark-frontmatter';
import gfm from 'remark-gfm';
import mdx from 'remark-mdx';
import parse from 'remark-parse';
import { unified } from 'unified';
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
  const yaml = tree.children[0];
  if (yaml?.type === 'yaml') {
    for (const match of yaml.value.matchAll(/^\s*(?:- )?(?:title|description|tagline|text): (.+)$/gm)) {
      const from = yaml.position.start.offset + text.indexOf('\n') + 1 + match.index
        + match[0].length - match[1].length;
      const value = match[1].replace(/^(['"])(.*)\1$/, '$2');
      if (/\p{L}/u.test(value)) items.push({ from, to: from + match[1].length, text: value, yaml: true });
    }
  }
  return items;
}

const sources = files(root).filter(path => /\.mdx?$/.test(path) && !path.includes('/cs/')
  && !readFileSync(path, 'utf8').includes(marker)).map(path => {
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
      const edits = items.map(item => ({
        ...item,
        value: item.yaml ? JSON.stringify(catalog[item.text])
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
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(join(directory, '.gitignore'), '*\n');
      // Keep the marker after YAML frontmatter so Astro still reads page metadata.
      const end = output.indexOf('\n---', 4);
      writeFileSync(target, end < 0 ? marker + '\n' + output
        : output.slice(0, end + 4) + '\n\n' + marker + output.slice(end + 4));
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
  for (const component of ['Header', 'Footer', 'DocsHub', 'PageTitle', 'ThemeSelect']) {
    const source = readFileSync(new URL(`../src/components/${component}.astro`, import.meta.url), 'utf8');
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
