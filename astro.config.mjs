import path from 'node:path';
import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import sitemap from '@astrojs/sitemap';
import starlight from '@astrojs/starlight';

import { docsLinks } from './src/docs-links.js';
import { sidebar } from './sidebar.mjs';
import { generateDocs } from './scripts/localize.mjs';
import { indexable } from './scripts/page-states.mjs';
import { locales, messages, routeLocale } from './scripts/locales.mjs';

generateDocs();

const localeConfig = Object.fromEntries(Object.entries(locales).map(([code, locale]) => [
	code === 'en' ? 'root' : routeLocale(code),
	{ label: locale.name, lang: locale.tag, dir: locale.dir },
]));

/**
 * Adds each sidebar label's translation to the navigation.
 *
 * A label is a msgid like any other, so a section reads in the language of the page beside it:
 * the page's own catalog first, then the Czech this repository authors, then the English the
 * label was written in. The root locale has no catalog, which is why the order matters: reading
 * the second step there would put Czech words in an English navigation.
 */
function localizeSidebar(items) {
	return items.map(item => ({
		...item,
		translations: {
			...item.translations,
			...Object.fromEntries(Object.keys(messages).flatMap(code => {
				const label = messages[code][item.label];
				if (!label || code === 'cs') return [];
				// A label is picked by a locale's configured `lang`, which is a catalog's tag
				// (`zh-Hans-CN`), and the route it serves is spelled differently and lowercased
				// (`zh-hans-cn`); both are offered, since a miss on the first falls back to a
				// short language code this catalog may not have (`zh` has no catalog at all).
				return [...new Set([locales[code].tag, routeLocale(code)])].map(key => [key, label]);
			})),
		},
		...(item.items ? { items: localizeSidebar(item.items) } : {}),
	}));
}

/**
 * The stylesheets from the CDN, loaded so that none of them holds up the first paint: as
 * `media=print` a stylesheet is fetched without blocking the render and switched on when it
 * arrives, and the `noscript` fallback keeps the page styled for a reader with no script.
 */
const deferredStylesheet = (href, integrity) => [
	{
		tag: 'link',
		attrs: {
			rel: 'stylesheet',
			href,
			...(integrity ? { integrity, crossorigin: 'anonymous', referrerpolicy: 'no-referrer' } : {}),
			media: 'print',
			onload: "this.onload=null; this.media='all';",
		},
	},
	{ tag: 'noscript', content: `<link rel="stylesheet" href="${href}">` },
];

const fontAwesome = [
	['fontawesome', 'sha384-m8DKa0MtZAZlyNgF18TSkQRYTPDY0sEELpwK2YijfYnVFH8kxiaO6hvopM168nue'],
	['solid', 'sha384-p/nJzgOJxEnSeUkMQ0nk5oPsUT5x8eOWi6pxU2ls9qcO9B78dCvZk0JSAOXWXUQN'],
].flatMap(([name, integrity]) => deferredStylesheet(
	`https://cdnjs.cloudflare.com/ajax/libs/font-awesome/7.3.1/css/${name}.min.css`,
	integrity,
));

export default defineConfig({
	site: 'https://docs.uflinux.org',
	output: 'static',
	trailingSlash: 'ignore',
	markdown: {
		processor: satteri({
			hastPlugins: [docsLinks({ docsRoot: path.resolve('./src/content/docs') })],
		}),
	},
	integrations: [
		// Locale alternates make each entry large. Keep chunks below the Pages asset limit.
		sitemap({
			entryLimit: 1000,
			// A page that falls back to English is marked rather than indexed, so it has no
			// business in the sitemap either; see scripts/page-states.mjs.
			filter: url => {
				const { pathname } = new URL(url);
				return !/\/languages\/?$/.test(pathname) && indexable(pathname);
			},
			i18n: {
				defaultLocale: 'root',
				locales: Object.fromEntries(
					Object.entries(localeConfig).map(([route, locale]) => [route, locale.lang]),
				),
			},
		}),
		// Starlight registers astro-expressive-code, which must be set up before MDX.
		starlight({
			// The brand is written `UFlinux` where a name stands as a brand: the wordmark in the
			// header, the page title of every page, and so `og:site_name`, which Starlight draws
			// from that title. Sentences say `UFLinux`, as uflinux.org's own sentences do; the
			// body text and its catalogs are the localisation pass's to settle.
			title: {
				en: 'UFlinux Docs',
				cs: 'Dokumentace UFlinux',
			},
			description:
				'Official documentation for UFLinux: a minimal Alpine Linux desktop for Wayland.',
			defaultLocale: 'root',
			locales: localeConfig,
			sidebar: localizeSidebar(sidebar),
			// Starlight appends the entry path relative to the repo root, e.g.
			// `src/content/docs/desktop/overview.mdx`.
			editLink: {
				baseUrl: 'https://github.com/UFlinux-project/docs/edit/main/',
			},
			social: [
				{
					icon: 'github',
					label: 'UFlinux on GitHub',
					href: 'https://github.com/UFlinux-project',
				},
			],
			tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
			routeMiddleware: './src/head-middleware.ts',
			credits: false,
			head: [
				{ tag: 'link', attrs: { rel: 'icon', href: 'https://uflinux.org/favicon.ico', type: 'image/vnd.microsoft.icon', sizes: '32x32' } },
				{ tag: 'link', attrs: { rel: 'icon', href: 'https://uflinux.org/favicon.png', type: 'image/png', sizes: '32x32' } },
				{ tag: 'link', attrs: { rel: 'icon', href: 'https://uflinux.org/favicon.svg', type: 'image/svg+xml', sizes: 'any' } },
				// The three origins below are named before any of their files is asked for, so
				// the connection is already open when the stylesheet, and the fonts that
				// stylesheet points at, start their round trip.
				{ tag: 'link', attrs: { rel: 'preconnect', href: 'https://cdnjs.cloudflare.com', crossorigin: 'anonymous' } },
				{ tag: 'link', attrs: { rel: 'preconnect', href: 'https://fonts.googleapis.com' } },
				{ tag: 'link', attrs: { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: 'anonymous' } },
				...fontAwesome,
				// Ubuntu is the text of the page but not the first thing on it: as `print` the
				// stylesheet is fetched without blocking the render and switched on when it
				// arrives, and `display=swap` keeps the fallback readable until then.
				...deferredStylesheet('https://fonts.googleapis.com/css2?family=Ubuntu:wght@400;500;700&display=swap'),
				{ tag: 'link', attrs: { rel: 'sitemap', href: '/sitemap.xml' } },
				{ tag: 'meta', attrs: { name: 'color-scheme', content: 'dark' } },
				{
					tag: 'meta',
					attrs: { name: 'theme-color', content: '#191919' },
				},
			],
			customCss: ['./src/styles/custom.css'],
			components: {
				Header: './src/components/Header.astro',
				Footer: './src/components/Footer.astro',
				ThemeProvider: './src/components/ThemeProvider.astro',
				ThemeSelect: './src/components/ThemeSelect.astro',
				PageTitle: './src/components/PageTitle.astro',
				Banner: './src/components/Banner.astro',
				TableOfContents: './src/components/TableOfContents.astro',
				FallbackContentNotice: './src/components/FallbackContentNotice.astro',
			},
		}),
	],
});
