import { fullLocales, knownPage, registry, resolve, statusOf } from '../scripts/page-states.mjs';
import catalogs from './.generated-translations.json';

export const locales: Record<string, {tag: string; name: string; dir: string}> = registry;
const messages: Record<string, Record<string, string>> = catalogs;
export function routeLocale(code: string) {
  return code === 'en' ? '' : locales[code].tag.toLowerCase();
}

export function codeForRoute(route: string) {
  return Object.keys(locales).find(code => routeLocale(code) === route) ?? 'en';
}

export function translated(code: string, text: string, czech = text) {
  return messages[code]?.[text] ?? (code === 'cs' ? czech : text);
}

/**
 * How much of a page the reader's language holds, from the record `generateDocs()` writes.
 * `partial` and `fallback` pages show English text and are marked, not indexed.
 */
export function pageStatus(routeId: string) {
  const { code, slug } = resolve('/' + routeId);
  return statusOf(code, slug);
}

/** The languages that hold every segment of a page, for the alternate links in its head. */
export function translatedLocales(routeId: string) {
  const { code, slug } = resolve('/' + routeId);
  return { code, slug, known: knownPage(slug), full: new Set(fullLocales(slug)) };
}

const codeByTag = new Map(Object.entries(locales)
  .map(([code, locale]) => [locale.tag.toLowerCase(), code] as const));

/**
 * The catalog code a `hreflang` value names, so alternates can be checked one by one.
 * Starlight writes the tag as the site config spells it (`pt-BR`); the lookup ignores case.
 */
export function codeForHreflang(tag: string) {
  return codeByTag.get(tag.toLowerCase());
}

