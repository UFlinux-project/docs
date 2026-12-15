import { readFileSync, readdirSync } from 'node:fs';
import gettext from 'gettext-parser';

const directory = new URL('../po/', import.meta.url);
export const locales = JSON.parse(readFileSync(new URL('locales.json', directory), 'utf8'));
export const messages = Object.fromEntries(
  readdirSync(directory).filter(name => name.endsWith('.po')).sort().map(filename => {
    const { translations } = gettext.po.parse(readFileSync(new URL(filename, directory)));
    return [filename.slice(0, -3), Object.fromEntries(
      Object.values(translations[''] ?? {})
        .filter(entry => entry.msgid && entry.msgstr[0] && !entry.comments?.flag?.includes('fuzzy'))
        .map(entry => [entry.msgid, entry.msgstr[0]])
    )];
  })
);

export function routeLocale(code) {
  return code === 'en' ? '' : locales[code].tag.toLowerCase();
}

