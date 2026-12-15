import { existsSync } from 'node:fs';
import { copyFile, readdir, readFile, writeFile } from 'node:fs/promises';
import { illustratedGuides } from '../sidebar.mjs';

const dist = new URL('../dist/', import.meta.url);
const slugs = new Set(illustratedGuides.map(({ slug }) => slug));
const pathFor = (address) => new URL(address).pathname.replace(/^\/|\/$/g, '');
const withoutLocale = (path) => path.slice(path.indexOf('/') + 1);
const fallback = (path) => {
	const slug = withoutLocale(path);
	const locale = path.split('/', 1)[0];
	return !['.md', '.mdx'].some(ext =>
		existsSync(new URL(`../src/content/docs/${locale}/${slug}${ext}`, import.meta.url)));
};

for (const name of (await readdir(dist)).filter(name => /^sitemap-\d+\.xml$/.test(name))) {
	const file = new URL(name, dist);
	const sitemap = await readFile(file, 'utf8');
	const filtered = sitemap.replace(/<url>([\s\S]*?)<\/url>/g, (entry) => {
		const location = entry.match(/<loc>(.*?)<\/loc>/)?.[1];
		if (!location) return entry;
		const path = pathFor(location);
		const localized = slugs.has(withoutLocale(path));
		if (!localized && !slugs.has(path)) return entry;
		if (localized && fallback(path)) return '';
		return entry.replace(/<xhtml:link\b[^>]*\bhref="([^"]*)"[^>]*\/>/g,
			(link, href) => {
				const alternate = pathFor(href);
				return slugs.has(withoutLocale(alternate)) && fallback(alternate) ? '' : link;
			});
	});
	const size = Buffer.byteLength(filtered, 'utf8');
	if (size > 25 * 1024 * 1024) {
		throw new Error(`${name} is ${size} bytes and exceeds the Cloudflare Pages 25 MiB asset limit. Lower sitemap.entryLimit in astro.config.mjs.`);
	}
	if (filtered !== sitemap) await writeFile(file, filtered);
}
// Reuse Astro's generated index so all locale links and future chunks stay current.
await copyFile(new URL('sitemap-index.xml', dist), new URL('sitemap.xml', dist));
