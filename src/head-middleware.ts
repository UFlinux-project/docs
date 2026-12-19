import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { codeForHreflang, pageStatus, translated, translatedLocales } from './localization';

/** The picture a shared link to any page of this site shows: the project's own card. */
const social = {
	image: 'https://uflinux.org/assets/og-image.jpg',
	width: '1200',
	height: '630',
};

/**
 * The head of every page: what a search engine may index, which languages claim this URL, and
 * the structured data that says who wrote it.
 *
 * Which pages are indexable is not decided here. `generateDocs()` records, for every page,
 * the languages whose catalog holds all of its text, and that record drives this middleware,
 * the sitemap filter and the build assertion, so an incomplete page cannot be indexed by one
 * part of the build and left out of the sitemap by another.
 */
export const onRequest = defineRouteMiddleware(({ locals, site }) => {
	const route = locals.starlightRoute;
	// The configured icon links replace Starlight's default shortcut icon.
	route.head = route.head.filter(({ tag, attrs }) => !(tag === 'link' && attrs?.rel === 'shortcut icon'));

	// A page that shows English text under another language's URL is not that language's page:
	// it is not indexed, and it does not claim to be one of the translations it is missing.
	// Starlight writes an alternate for every language the site serves, whatever exists.
	const { code, known, full } = translatedLocales(route.id);
	if (code !== 'en' && known && pageStatus(route.id) !== 'full') {
		route.head.push({ tag: 'meta', attrs: { name: 'robots', content: 'noindex,follow' } });
	}
	if (known) {
		route.head = route.head.filter(({ tag, attrs }) => {
			// Starlight types an attribute's value as `string | true`; only a real `hreflang`
			// is one of the alternates this chooses between.
			if (tag !== 'link' || attrs?.rel !== 'alternate' || typeof attrs.hreflang !== 'string') return true;
			return attrs.hreflang === 'x-default' || full.has(codeForHreflang(attrs.hreflang) ?? '');
		});
	}

	if (/(?:^|\/)404$/.test(route.id)) {
		route.head = route.head.filter(({ tag, attrs }) =>
			!(tag === 'link' && (attrs?.rel === 'canonical' || attrs?.hreflang)) &&
			!(tag === 'meta' && attrs?.property === 'og:url'));
		route.head.push({ tag: 'meta', attrs: { name: 'robots', content: 'noindex,follow' } });
		return;
	}

	const canonical = route.head.find(({ tag, attrs }) => tag === 'link' && attrs?.rel === 'canonical')?.attrs?.href;
	if (/(?:^|\/)languages$/.test(route.id)) return;
	if (!site || typeof canonical !== 'string') return;

	// Starlight writes the title, the description and the card of a shared link, and leaves the
	// picture out; this is the one the project's own pages show, so a shared document and a
	// shared front page look like neighbours. The alternative text is a catalog entry like any
	// other, so the card reads in the language of the page it describes.
	const translate = (english: string, czech: string) => translated(code, english, czech);
	const picture = translate('The UFlinux desktop: Start menu, taskbar and windows on the Dark Ivy wallpaper.',
		'Plocha UFlinux: nabídka Start, hlavní panel a okna na tapetě Dark Ivy.');
	route.head.push(
		{ tag: 'meta', attrs: { property: 'og:image', content: social.image } },
		{ tag: 'meta', attrs: { property: 'og:image:width', content: social.width } },
		{ tag: 'meta', attrs: { property: 'og:image:height', content: social.height } },
		{ tag: 'meta', attrs: { property: 'og:image:alt', content: picture } },
		{ tag: 'meta', attrs: { name: 'twitter:image', content: social.image } },
		{ tag: 'meta', attrs: { name: 'twitter:image:alt', content: picture } },
	);

	const home = route.id === (route.locale ?? '');
	const websiteId = new URL('#website', site).href;
	const { title, description } = route.entry.data;
	const page = {
		'@type': home ? 'CollectionPage' : 'TechArticle',
		'@id': canonical + (home ? '#webpage' : '#article'),
		url: canonical,
		...(home ? { name: title } : { headline: title, mainEntityOfPage: canonical }),
		description,
		inLanguage: route.entryMeta.lang,
		isPartOf: { '@id': websiteId },
		about: { '@id': 'https://uflinux.org/#software' },
	};
	const graph: object[] = [page];
	if (home && !route.locale) {
		graph.push({
			'@type': 'WebSite',
			'@id': websiteId,
			url: site.href,
			name: route.siteTitle,
			inLanguage: ['en', 'cs'],
		});
	}

	route.head.push({
		tag: 'script',
		attrs: { type: 'application/ld+json' },
		content: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c'),
	});
});
