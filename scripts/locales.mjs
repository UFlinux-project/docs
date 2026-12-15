import { readFileSync, readdirSync } from 'node:fs';
import gettext from 'gettext-parser';

const directory = new URL('../po/', import.meta.url);
export const locales = JSON.parse(readFileSync(new URL('locales.json', directory), 'utf8'));
const catalogs = Object.fromEntries(
  readdirSync(directory).filter(name => name.endsWith('.po')).sort().map(filename => {
    const { translations } = gettext.po.parse(readFileSync(new URL(filename, directory)));
    return [filename.slice(0, -3), Object.fromEntries(
      Object.values(translations[''] ?? {})
        .filter(entry => entry.msgid && entry.msgstr[0] && !entry.comments?.flag?.includes('fuzzy'))
        .map(entry => [entry.msgid, entry.msgstr[0]])
    )];
  })
);

// Keep script variants separate and use the same parent catalogs as the coverage audit.
const scriptVariants = new Set(['az_IR', 'be@latin', 'en@shaw', 'kk@latin', 'sr@latin', 'uz@cyrillic', 'zh_CN', 'zh_TW']);
const overrides = new Map([['ca@valencia', 'ca'], ['sr@ije', 'sr'], ['zh_HK', 'zh_TW']]);

export const messages = Object.fromEntries(Object.entries(catalogs).map(([code, catalog]) => {
  const parent = scriptVariants.has(code) ? undefined
    : overrides.get(code) ?? (code.includes('_') ? code.split('_', 1)[0] : undefined);
  return [code, { ...catalogs[parent], ...catalog }];
}));

export function routeLocale(code) {
  return code === 'en' ? '' : locales[code].tag.toLowerCase();
}

