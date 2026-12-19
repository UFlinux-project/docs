// Checks the built site against what the build meant, so that a mistake in the translation
// pipeline, the head middleware or the sitemap fails the build rather than ships.
//
// Cloudflare Pages runs `npm run build`, so this runs as `postbuild`: there is no workflow in
// this repository to run a test for us, and a claim about the site that nothing checks is not
// a property of the site. What it checks, it reads from `src/.generated-routes.json` — the
// same record the notice, the `noindex` and the sitemap filter act on — so a page cannot be
// advertised by one part of the build and hidden by another without this saying so.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { indexable, registry, resolve, statusOf } from './page-states.mjs';

const dist = new URL('../dist/', import.meta.url);
const prefixOf = code => (code === 'en' ? '' : registry[code].tag.toLowerCase());
const codeOfTag = new Map(Object.entries(registry).map(([code, locale]) => [locale.tag.toLowerCase(), code]));

/** Every HTML file the build wrote, as site paths. */
function pages(directory, found = []) {
  for (const name of readdirSync(new URL(directory, dist))) {
    const where = new URL(`${directory}${name}`, dist);
    if (statSync(where).isDirectory()) pages(`${directory}${name}/`, found);
    else if (name === 'index.html') found.push(`${directory}${name}`);
  }
  return found;
}

const failures = [];
const say = (path, why) => failures.length < 20 && failures.push(`${path}: ${why}`);

const site = pages('');
for (const path of site) {
  const html = readFileSync(new URL(path, dist), 'utf8');
  const { code, slug } = resolve(`/${path.slice(0, -'index.html'.length)}`);
  const status = statusOf(code, slug);
  const marked = /name="robots" content="[^"]*noindex/.test(html);
  const notice = html.match(/class="uf-fallback" data-status="([a-z]+)"/)?.[1];
  // The pages the site itself declines to advertise, for a reason of their own.
  const spare = /(?:^|\/)(?:404|languages)$/.test(path.replace(/\/index\.html$/, ''));

  if (status !== 'full' && code !== 'en' && !marked && !spare) say(path, `shows English (${status}) but is not marked noindex`);
  if (status === 'full' && marked && !spare) say(path, 'is complete but marked noindex');
  if (status !== 'full' && code !== 'en' && notice !== status) say(path, `is ${status} but the notice says ${notice ?? 'nothing'}`);
  if (status === 'full' && notice) say(path, `is complete but shows the ${notice} notice`);
  if (!spare && status === 'full' && !/property="og:image"/.test(html)) say(path, 'has no picture for a shared link');

  for (const [, tag] of html.matchAll(/rel="alternate" hreflang="([^"]+)"/g)) {
    if (tag === 'x-default') continue;
    const locale = codeOfTag.get(tag.toLowerCase());
    if (locale && statusOf(locale, slug) !== 'full') say(path, `offers ${tag} as a translation of a page that language does not hold`);
  }

  // The contents list sits beside the article, not before it: whatever else a page opens
  // with, the first heading it holds is its own title.
  const first = html.search(/<h[1-6][\s>]/);
  const title = html.search(/<h1[\s>]/);
  if (first >= 0 && first !== title) say(path, `opens with ${html.slice(first + 1, first + 4)} before its title`);
}

// Every page in every language the build was asked to publish is in the deploy.
for (const [slug, state] of Object.entries(JSON.parse(
  readFileSync(new URL('../src/.generated-routes.json', import.meta.url), 'utf8')))) {
  for (const code of [...state.full, ...state.partial]) {
    const path = `${prefixOf(code) ? prefixOf(code) + '/' : ''}${slug ? slug + '/' : ''}index.html`;
    // Pages wants the site's own not-found page at one flat name, wherever it is configured.
    const flat = `${prefixOf(code) ? prefixOf(code) + '/' : ''}404.html`;
    if (!existsSync(new URL(path, dist)) && !existsSync(new URL(flat, dist))) {
      say('/' + path, 'the catalog says this page exists and the build did not write it');
    }
  }
}

// What the sitemap offers is what the site lets a search engine keep.
for (const name of readdirSync(dist).filter(file => /^sitemap-\d+\.xml$/.test(file))) {
  for (const [, address] of readFileSync(new URL(name, dist), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const { pathname } = new URL(address);
    if (!indexable(pathname)) say(name, `${pathname} is in the sitemap and marked otherwise`);
  }
}

if (failures.length) {
  process.stderr.write(`assert-build: ${failures.length} problem(s)\n  ${failures.join('\n  ')}\n`);
  process.exit(1);
}
process.stdout.write(`assert-build: ${pages('').length} pages, every one marked as its catalog says.\n`);
