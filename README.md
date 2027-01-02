# UFLinux documentation

Public user documentation for the [UFLinux](https://github.com/UFlinux-project) project, built
with [Astro Starlight](https://starlight.astro.build).

- Live site: <https://docs.uflinux.org>
- Much of the content follows the developer notes in
  [`UFlinux-project/uflinux`](https://github.com/UFlinux-project/uflinux). Derived pages link to the current source, and historical records can link to a specific revision.
- Languages: English at the root and the supported locales under their language tags.
  A page whose catalog holds only part of its text, or none of it, shows the English source
  for the rest, says so in a notice above the heading, and is marked `noindex` and left out of
  the sitemap until its catalog is complete. The Cloudflare Pages build therefore publishes no
  untranslated page as a translation, and `scripts/assert-build.mjs` fails the build when the
  published site disagrees.

## Layout

```
astro.config.mjs        site, branding, i18n, Starlight plugins
sidebar.mjs             explicit navigation for all language routes
src/content.config.ts   frontmatter schema (adds `source` and `status`)
src/docs-links.js       Markdown processor plugin: resolves relative `.md` links to routes
src/content/docs/       English pages
src/content/docs/cs/    Czech pages, mirrored slugs
src/components/         UpstreamSource.astro, PageTitle.astro (status badge),
                        TranslationNotice.astro (a page that falls back to English)
src/screenshot-captions.mjs  the alt text and caption of every screenshot, with its Czech
src/styles/custom.css   brand tokens and site-wide tweaks
scripts/page-states.mjs which language holds which page, as the build recorded it
scripts/page-pairs.mjs  how far each authored Czech page still mirrors its English source
scripts/assert-build.mjs postbuild: checks the built site says what the build meant
public/                 favicon, _headers, _redirects
```

Pages link to each other with a `.md` extension so the sources stay readable on GitHub. Astro
publishes such links verbatim, so the `docsLinks()` hast plugin in `astro.config.mjs` rewrites
them to site routes at build time; relative links without an extension are left alone.

`status:` in a page's frontmatter (`Supported`, `Experimental`, `Draft`) renders as a badge
above the heading. `source:` records the upstream file and feeds the provenance footer.

## Local development

Node.js 22.23.4 or newer is required (Astro 7 requirement; also pinned in `.node-version`).

```sh
npm install
npm run dev      # http://localhost:4321
npm run check    # type and content check
npm run build    # static site into dist/
npm run preview  # serve the built site
npm run clean    # dist/, .astro/, and the route record
```

`npm run build` is bracketed by two assertion scripts, because Pages runs that one command and a
claim about the site that nothing checks is not a property of it. `prebuild` runs
`scripts/assert-catalog.mjs`, which reads what the build is given: every catalog covers the
template after the regional merge, every screenshot caption reached the template, and every
sidebar entry has a page. `postbuild` runs `scripts/assert-build.mjs` and then `astro check`.

Add new pages to `sidebar.mjs`, then run `node scripts/localize.mjs --extract` to update
`po/uflinux-docs.pot`. Merge the updated template into the locale catalogs with
`msgmerge -U --backup=none LOCALE.po uflinux-docs.pot` from `po/`. Translate prose and
labels in the catalog. The Astro build generates complete translated pages from the
catalogs and retains the authored Czech pages. The Czech prose of a page that mirrors its
English source segment for segment is lifted from that page itself, so a Czech page worth
pairing is worth writing to pair: the two files have to hold the same runs in the same
order, with the same headings, bold words and links, and `--import-czech` prints the pages
whose count or order drifted instead of pairing them, because pairing a drifted page would
write a heading down as the translation of a sentence. `scripts/page-pairs.mjs` prints the
same report on its own.

A generated page carries whatever its catalog holds, paragraph by paragraph, and shows the
English source for the rest. `generateDocs()` records which languages hold all of each page in
`src/.generated-routes.json`; the notice, the `noindex`, the sitemap filter and
`scripts/assert-build.mjs` all read that one record, so a page cannot be advertised by one part
of the build and hidden by another. A catalog that holds nothing about a page leaves it to
Starlight's own fallback, which the same record marks.

## Deployment

Deployed to **Cloudflare Pages** with *Connect to Git*; Cloudflare runs the build, so there is
no deploy workflow in this repository.

| Setting | Value |
| --- | --- |
| Framework preset | Astro |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | `/` |

Node.js 22.23.4 is the Pages default and satisfies Astro 7; `.node-version` pins it explicitly.
`astro.config.mjs` sets `site` — point it at the Pages domain or your custom domain before the
first deploy, since it drives canonical URLs and the sitemap.

`public/_headers` and `public/_redirects` are copied into `dist/` and read by Pages.

## Licence

GPL-3.0-only, matching the distribution.

## Shared website design

The documentation follows the dark design of https://uflinux.org/, using Ubuntu typography
and the live logo and favicons hosted at https://uflinux.org/. Fonts load from Google
Fonts with system-font fallbacks. Navigation and footers use the selected language where a translation is available.
The navbar mirrors the main website’s dimensions, responsive navigation, and language button, and
the storefront and the package browser use the same header down to their breakpoints. Its last
item is the storefront at `store.uflinux.org`, in the language of the page. The two sites offer
the trip between them as a button at the top of every page, level with the page's own heading,
so the navbar stays the one thing all four share word for word.
Search and mobile documentation controls sit in a separate toolbar. Both homepages show
the documentation sidebar (available through the menu on mobile).
The English and Czech homepages are documentation hubs; the full original introductions
live at `/introduction/` and `/cs/introduction/`.

The illustrated guides use 10-bit SDR AVIF screenshots from the actual desktop and
apps. Put the full-resolution AVIFs in `public/screenshots/`, record the
native dimensions in `src/screenshots.json`, and add the picture's alt text and caption,
the Czech beside the English, to `src/screenshot-captions.mjs`. `--extract` writes them into
the template like any other text, so a caption is read from the page's own catalog and
`Screenshot.astro` holds no wording of its own. When a screenshot also appears on the main website, use the same
encoded files there. Capture in a clean UFLinux session using the packaged GTK
theme, icon and cursor sets, fonts, and wallpaper. For an isolated app capture,
load the packaged assets and check the effective settings inside that session.
Use Fontconfig to verify the resolved Ubuntu Sans variable fonts and inspect the UFLinux
logo, app and symbolic icons, and localized characters in the encoded screenshot.
When encoding AVIF with FFmpeg, use `-bsf:v extract_extradata` to populate the
codec configuration browsers require. The docs build checks this field in every
AVIF screenshot.

The header links to a full-page language picker. Its card data mirrors the main
website, while the route index allows equivalent guides and anchors to stay in
view during a language change.

Astro generates the multilingual sitemap index and limits each numbered sitemap
to 1,000 entries so locale alternates fit under the Cloudflare Pages asset limit.
A page that falls back to English is left out of it, as it is marked `noindex`: the sitemap
offers the languages that hold the page.
`npm run build` also runs `postbuild`, copying the generated index to `/sitemap.xml`, and ends in
`astro check`: Pages runs the build command and nothing else, so the type checker is part of the
build and a component that no longer compiles fails a deploy instead of passing unnoticed.
Both the HTML sitemap link and `robots.txt` advertise this URL. The numbered files and
`/sitemap-index.xml` remain available; the alias updates on every build.

Custom interface icons match uflinux.org: Font Awesome 7.3.1 from cdnjs, using
the same core, solid, and regular stylesheets with integrity hashes, loaded as
`media=print` so none of them holds up the first render. The two homepage actions carry
their own glyph — `arrow-right` for the one that stays on the site and goes on reading,
`download` for the one that leaves it and takes a file; artwork and licence links stay plain.
Starlight retains its built-in control icons.
