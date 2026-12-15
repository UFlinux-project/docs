import registry from '../po/locales.json';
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
