import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { SITE, data, fill, preview } from '../scripts/pages.ts';
import { MADE, made } from '../scripts/previews.ts';
import { PAGES, pageOf } from '../src/pages.ts';
import { NOTES } from '../src/notes.ts';
import { RUNS } from '../src/catalog.ts';

const here = (p: string) => new URL(`../${p}`, import.meta.url), shell = readFileSync(here('index.html'), 'utf8'), html = new Map(PAGES.map((p) => [p.path, fill(shell, p)]));
const meta = (page: string, name: string) => new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)">`).exec(page)?.[1];

test('every project and every study has its own page', () => {
  for (const name of Object.keys(NOTES)) assert.ok(PAGES.some((p) => p.view === 'projects' && p.item === name), name);
  for (const [name] of RUNS) assert.ok(PAGES.some((p) => p.view === 'research' && p.item === name), name);
  assert.equal(new Set(PAGES.map((p) => p.path)).size, PAGES.length);
  assert.equal(pageOf({ view: 'nope', item: null }).path, '/');
});

test('no two pages have the same name or text, and none is empty', () => {
  assert.equal(new Set(PAGES.map((p) => p.title)).size, PAGES.length);
  assert.equal(new Set(PAGES.map((p) => p.description)).size, PAGES.length);
  for (const { path, title, description } of PAGES) {
    assert.ok(description.length > 50 && description.length < 260, `${path}: ${description.length} letters`);
    assert.doesNotMatch(`${title} ${description}`, /undefined|null|<[a-z/]|—/, path);
  }
});

test('each page says who it is to search engines and to whoever it is shared with', () => {
  for (const page of PAGES) {
    const text = html.get(page.path)!;
    assert.ok(text.includes(`<link rel="canonical" href="${SITE}${page.path}">`) && meta(text, 'og:url') === SITE + page.path, page.path);
    assert.ok(meta(text, 'og:title') && meta(text, 'description') === meta(text, 'og:description'), page.path);
    for (const [, json] of text.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) assert.equal(JSON.parse(json!)['@context'], 'https://schema.org');
    assert.ok(data(page).length && /<article id="flat">.*<h1>[^<]+/s.test(text) && !/undefined|\[object/.test(text), page.path);
  }
});

test('every link in the plain text goes somewhere', () => {
  const paths = new Set(PAGES.map((p) => p.path));
  for (const [path, text] of html) for (const [, href] of text.slice(text.indexOf('<article id="flat">')).matchAll(/href="([^"]+)"/g)) {
    if (href!.startsWith('/')) assert.ok(paths.has(href!) || existsSync(here(`public${href}`)), `${path} links to ${href}`);
    else assert.match(href!, /^(https:\/\/|mailto:nehasharma\.byte@gmail\.com(\?subject=[\w%]+)?$)/, path);
  }
});

test('the menu in the page and the list of pages agree', () => {
  const menu = [...shell.matchAll(/<a class="ctr" data-id="(\w+)" href="([^"]+)"/g)];
  assert.equal(menu.length, 7);
  for (const [, id, href] of menu) assert.equal(PAGES.find((p) => p.view === id && !p.item)?.path, href);
});

test('every page has an up-to-date preview of the right size (make them with: npm run previews)', () => {
  const log = JSON.parse(readFileSync(MADE, 'utf8')) as Record<string, string>;
  for (const page of PAGES) {
    if (page.view) assert.equal(log[preview(page).slice(10, -4)], made(page), `${page.path}: something on the card changed`);
    const file = here(`public${preview(page)}`);
    assert.ok(existsSync(file), `${page.path} has no preview yet`);
    const jpg = readFileSync(file), at = jpg.findIndex((b, i) => b === 0xff && (jpg[i + 1] === 0xc0 || jpg[i + 1] === 0xc2)); // where a JPG says how big it is
    assert.deepEqual([jpg.readUInt16BE(at + 7), jpg.readUInt16BE(at + 5)], [1200, 630], page.path);
    assert.ok(jpg.length < 200_000, `${page.path}: ${Math.round(jpg.length / 1000)} KB`);
  }
});

test('the photo is small, holds no hidden data and is only on the home page and the résumé page', async () => {
  const { readFileSync } = await import('node:fs'), read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url)), photo = read('public/me.jpg');
  assert.ok(photo.length < 30_000, `${photo.length} bytes`);
  for (const secret of ['Exif', 'http://ns.adobe.com', 'GPS', 'Photoshop']) assert.ok(!photo.includes(secret), secret); // camera, place and editing details
  assert.equal(read('src/app.js').toString().split('/me.jpg').length, 2);
  assert.equal(read('index.html').toString().split('/me.jpg').length, 2);
  assert.match(read('scripts/pages.ts').toString(), /Googlebot-Image\\nDisallow: \/me\.jpg/);
});

// Rules for the home page's header once hit every header on the site: in the research panels the title and the close button landed on top of the text.
test('styles for one page stay on that page', () => {
  const css = readFileSync(new URL('../src/styles/site.css', import.meta.url), 'utf8').concat(readFileSync(new URL('../src/styles/home.css', import.meta.url), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, ''), html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const selectors = [...css.matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1]!.split(',')).map((s) => s.trim());
  assert.deepEqual(selectors.filter((s) => /^(?:html\.dark )?(?:header|h1|h2|h3|em|p|section|article)\b/.test(s)), [], 'give it a class first');
  const hello = /<header class="hello">[\s\S]*?<\/header>/.exec(html)![0], app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  for (const [, name] of hello.matchAll(/class="([\w-]+)"/g)) if (!['hello', 'btn', 'lead', 'go'].includes(name!)) assert.ok(!new RegExp(`[' "]${name}[' "]`).test(app), `.${name} is used on other pages, too`);
});
