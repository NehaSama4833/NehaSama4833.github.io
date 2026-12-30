// Gives every page its own address, after each build: /projects/plumbline/, /research/osen/ and so on.
// Each one is the same site, but with its own name, its own preview when someone shares it, and its text already in it.
// So Google can read every project, a shared link shows what it's about, and the site still says something if its scripts can't run.
import { ABOUT } from '../src/about.ts';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { BRIEFS, PROJ, RUNS } from '../src/catalog.ts';
import { ALSO, TIMELINE, month } from '../src/career.ts';
import { withNewest } from '../src/newest.ts';
import { NOTES } from '../src/notes.ts';
import type { Live } from './contract.ts';
import { PAGES, type Page } from '../src/pages.ts';
import { slug } from '../src/route.ts';

export const SITE = 'https://nehavoc.dev', GH = 'https://github.com/NehaSama4833/';
const LINKS = [['GitHub', 'https://github.com/NehaSama4833'], ['LinkedIn', 'https://www.linkedin.com/in/neha-sharma-b08737316'], ['X', 'https://x.com/Nehaa_4833'], ['Sessionize', 'https://sessionize.com/NehaSharma/'], ['Builder Center', 'https://builder.aws.com/community/@NehaSharma4833'], ['dev.to', 'https://dev.to/neha_sharmaa'], ['Medium', 'https://medium.com/@Nehaa_4833']] as const;
const root = new URL('../', import.meta.url), live = new URL('src/data/live.json', root), sheet = withNewest(readFileSync(new URL('nyx/fact-sheet.md', root), 'utf8'), existsSync(live) ? (JSON.parse(readFileSync(live, 'utf8')) as Live).medium.articles : []);

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const list = (items: string[], tag = 'ul'): string => `<${tag}>${items.map((x) => `<li>${x}</li>`).join('')}</${tag}>`;
const link = (href: string, text: string): string => `<a href="${esc(href)}">${text}</a>`;
const table = (rows: [string, string][]): string => `<table>${rows.map(([a, b]) => `<tr><th scope="row">${esc(a)}</th><td>${esc(b)}</td></tr>`).join('')}</table>`;
const go = (view: string, item: string | null, text: string): string => link(PAGES.find((p) => p.view === view && p.item === item)!.path, text);
// lines from Nyx's fact sheet: the same facts she answers with, so there is only one place to keep them right
const facts = (...topics: string[]): string[] => topics.flatMap((t) => (sheet.split(`\n## ${t}\n`)[1] ?? '').split('\n## ')[0]!.split('\n').filter((l) => l.startsWith('- ')).map((l) => esc(l.slice(2)).replace(/https?:\/\/[^\s<]+[^\s<.]/g, (url) => link(url, url.replace(/^https?:\/\//, '')))));

const projects = (): string => PROJ.map(({ c, items }) => `<h3>${c}</h3>${list(items.map(([name, what, finding]) => `${go('projects', name, name)}: ${esc(what)} ${esc(finding)}`))}`).join('') + list([`${go('projects', 'pod-neha', 'pod/neha')}: this website`]);
const studies = (): string => list(RUNS.map(([name, , question, finding]) => `${go('research', name, slug(name))}: ${esc(question)} ${esc(finding)}`));

function project(name: string): string {
  const note = NOTES[name]!, parts = PROJ.flatMap(({ items }) => items).find(([n]) => n === name)?.[3] ?? [];
  return `<p class="q">${note.q}</p><h2>Why I care</h2><p>${note.why}</p>${note.built ? `<h2>What I built</h2>${list(note.built)}` : ''}${parts.length ? `<h2>How it works</h2>${list(parts.map((p) => { const [a, b] = p.split('|'); return `<b>${esc(a!)}</b>${b ? `: ${esc(b)}` : ''}`; }), 'ol')}` : ''}${note.res ? `<h2>Result: ${esc(note.res)}</h2>` : ''}${note.bars ? table(note.bars.map(([label, , text]) => [label, text])) : ''}${[note.x1, note.x2].filter(Boolean).map((x) => `<p>${x}</p>`).join('')}<h2>Honest limits</h2>${list(note.sticky)}<p>${link(GH + note.repo, 'The code is on GitHub')}</p>`;
}
function study(name: string): string {
  const b = BRIEFS[name]!, [, , , finding, repo] = RUNS.find(([n]) => n === name)!;
  if (!b.f) return `<p class="q">${esc(b.q)}</p><h2>Why it matters</h2><p>${esc(b.why!)}</p><h2>Where it is now</h2><p>${esc(b.now!)}</p><p>I'll share the results once I trust them.</p>`;
  return `<p class="q">${esc(b.q)}</p><p><b>${esc(finding)}</b></p><h2>What I did</h2><p>${esc(b.set!)}</p><h2>Result: ${esc(b.ct!)}</h2>${table(b.bars!.map(([label, value]) => [label, `${value}${b.u}`]))}<h2>What I found</h2>${list(b.f.map(esc), 'ol')}<h2>Honest limits</h2><p>${esc(b.lim!)}</p><p>${link(GH + repo, 'The code is on GitHub')}</p>`;
}
const MAIL = link('mailto:nehasharma.byte@gmail.com', 'nehasharma.byte@gmail.com'), PDF = link('/Neha-Sharma-Resume.pdf', 'one-page résumé (PDF)');
const TEXT: Record<string, () => string> = {
  home: () => `<p>I'm a Computer Science and Engineering student in Pune. I build ML systems, break them on purpose and write down what happened.</p>${ABOUT.map((p) => `<p>${p}</p>`).join('')}<p><b>I'm looking for a 3 to 6 month internship from May or June 2027.</b> Here's my ${PDF}, or write to ${MAIL}.</p><h2>Projects</h2>${projects()}<h2>Research</h2>${studies()}<h2>More</h2>${list(PAGES.filter((p) => p.view && !p.item && !['projects', 'research'].includes(p.view)).map((p) => link(p.path, p.title.split(' · ')[0]!)))}`,
  projects, research: studies,
  writing: () => list(facts('writing')),
  resume: () => `<p>Get it as a ${PDF}.</p><h2>Timeline</h2>${list(TIMELINE.map((x) => `${month(x.when)}: ${x.to ? link(x.to, esc(x.what)) : esc(x.what)}. ${esc(x.more)}`))}<p>${esc(ALSO)}.</p><h2>About me</h2>${list(facts('who Neha is', 'certifications', 'skills', 'open source', 'talks', 'community'))}`,
  community: () => list(facts('community', 'talks')),
  contact: () => `<p>Write to ${MAIL}.</p>${list(facts('contact and links'))}`,
  socials: () => list([...LINKS.map(([name, url]) => link(url, name)), MAIL]),
  security: () => list(facts('this website')),
};

export function text(page: Page): string {
  const { view, item } = page, name = item ? (view === 'projects' ? NOTES[item]!.title : slug(item)) : view ? page.title.split(' · ')[0]! : 'Neha Sharma';
  const up = view ? `<p class="crumb">${link('/', 'Neha Sharma')}${item ? ` / ${go(view, null, PAGES.find((p) => p.view === view && !p.item)!.title.split(' · ')[0]!)}` : ''}</p>` : '';
  return `<article id="flat">${up}<h1>${esc(name)}</h1>${item ? (view === 'projects' ? project(item) : study(item)) : TEXT[view ?? 'home']!()}<p class="crumb">${LINKS.map(([n, url]) => link(url, n)).join(' · ')}</p></article>`;
}

// what a search engine should know, in the words it understands (schema.org)
export function data(page: Page): object[] {
  const neha = { '@type': 'Person', '@id': `${SITE}/#neha`, name: 'Neha Sharma', url: `${SITE}/` }, url = SITE + page.path;
  if (!page.view) return [{ '@context': 'https://schema.org', '@type': 'ProfilePage', url, mainEntity: { ...neha, description: page.description, jobTitle: 'Computer Science and Engineering student', affiliation: { '@type': 'CollegeOrUniversity', name: 'Nutan Maharashtra Institute of Engineering and Technology' }, homeLocation: { '@type': 'Place', name: 'Pune, India' }, knowsAbout: ['MLOps', 'ML infrastructure', 'LLM serving', 'Kubernetes', 'AI security'], sameAs: LINKS.map(([, href]) => href) } }];
  const trail = [PAGES[0]!, PAGES.find((p) => p.view === page.view && !p.item)!, ...(page.item ? [page] : [])];
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.title.replace(/ · Neha Sharma$/, ''), item: SITE + p.path })) };
  if (!page.item) return [crumbs];
  const repo = page.view === 'projects' ? NOTES[page.item]!.repo : RUNS.find(([n]) => n === page.item)![4];
  return [crumbs, { '@context': 'https://schema.org', '@type': repo ? 'SoftwareSourceCode' : 'TechArticle', name: page.title.replace(/ · Neha Sharma$/, ''), headline: page.title.replace(/ · Neha Sharma$/, ''), description: page.description, url, author: neha, ...(repo ? { codeRepository: GH + repo } : {}) }];
}

export const preview = ({ view, item }: Page): string => (view ? `/previews/${[view, item && slug(item)].filter(Boolean).join('-')}.jpg` : '/og.jpg');

export function fill(shell: string, page: Page, hasPreview = true): string {
  const url = SITE + page.path, image = SITE + (hasPreview ? preview(page) : '/og.jpg'), named = page.title.replace(/ · Neha Sharma$/, '');
  let html = shell;
  const put = (find: RegExp, value: string) => { if (!find.test(html)) throw new Error(`index.html has no ${find}`); html = html.replace(find, () => value); };
  put(/<title>[^<]*<\/title>/, `<title>${esc(page.title)}</title>`);
  put(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(page.description)}">`);
  put(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
  put(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`);
  put(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(named)}">`);
  put(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(page.description)}">`);
  put(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${image}">`);
  if (page.view) put(/<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${esc(named)}">`);
  put(/<\/head>/, `${data(page).map((d) => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>\n`).join('')}</head>`);
  put(/<!-- flat -->/, text(page));
  return html;
}

// The letters a page starts with are fetched right away, so the text doesn't change shape while you're already reading.
const FONTS = (page: Page): string[] => ['instrument-serif-latin-400-normal', ...(page.view === 'projects' && page.item ? ['caveat-latin-400-normal', 'caveat-latin-700-normal'] : ['geist-latin-400-normal'])];

export function writePages(dist: URL): number {
  const shell = readFileSync(new URL('index.html', dist), 'utf8'), files = existsSync(new URL('assets/', dist)) ? readdirSync(new URL('assets/', dist)) : [];
  const early = (page: Page): string => FONTS(page).map((name) => files.find((f) => f.startsWith(name) && f.endsWith('.woff2'))).filter(Boolean).map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin>`).join('');
  for (const page of PAGES) {
    const folder = new URL(`.${page.path}`, dist);
    mkdirSync(folder, { recursive: true });
    writeFileSync(new URL('index.html', folder), fill(shell, page, existsSync(new URL(`.${preview(page)}`, dist))).replace('</head>', `${early(page)}</head>`));
  }
  writeFileSync(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map((p) => `<url><loc>${SITE}${p.path}</loc></url>`).join('\n')}\n</urlset>\n`);
  writeFileSync(new URL('robots.txt', dist), `User-agent: *\nDisallow: /me.jpg\nAllow: /\n\n# the photo is for people who visit, not for image search\nUser-agent: Googlebot-Image\nDisallow: /me.jpg\n\nSitemap: ${SITE}/sitemap.xml\n`);
  return PAGES.length;
}
