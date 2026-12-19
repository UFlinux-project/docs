import { readFileSync, readdirSync } from 'node:fs';
import gettext from 'gettext-parser';

const directory = new URL('../po/', import.meta.url);
export const locales = JSON.parse(readFileSync(new URL('locales.json', directory), 'utf8'));
export const catalogs = Object.fromEntries(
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
const scriptVariants = new Set(['be@latin', 'sr@latin', 'uz@cyrillic', 'zh_CN', 'zh_TW']);
const overrides = new Map([['ca@valencia', 'ca'], ['sr@ije', 'sr'], ['zh_HK', 'zh_TW']]);

/**
 * The catalog a code inherits its untranslated strings from, when it inherits from one at all.
 * Exported because `scripts/assert-catalog.mjs` checks that a variant really does end up with
 * what its base language has: this rule is the only thing standing between seven regional
 * catalogs and a half-English page.
 */
export function parentOf(code) {
  if (scriptVariants.has(code)) return undefined;
  const override = overrides.get(code);
  if (override) return override;
  return code.includes('_') ? code.split('_', 1)[0] : undefined;
}

/** Each code and the catalog it inherits from, so an assertion can walk the same rule. */
export const parents = Object.fromEntries(Object.keys(catalogs).map(code => [code, parentOf(code)]));

export const messages = Object.fromEntries(Object.entries(catalogs).map(([code, catalog]) => {
  const parent = parentOf(code);
  return [code, { ...(parent ? catalogs[parent] : undefined), ...catalog }];
}));

export function routeLocale(code) {
  return code === 'en' ? '' : locales[code].tag.toLowerCase();
}

