import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THREATS, communityPage, crowd, entries, esc, icon, kiteHTML, kitesPage, mailPage, pencilPage, securityPage, together } from '../src/more.ts';
import type { Page, Shelf } from '../src/shelf.ts';
import { ITEMS } from '../src/pages.ts';

const TALKS = JSON.parse(readFileSync(new URL('../content/talks.json', import.meta.url), 'utf8')) as { title: string; where: string; when: string; about: string }[];
const people = together(TALKS), kites = ['github', 'linkedin', 'x', 'sessionize', 'builder', 'devto', 'medium', 'email'], SCREENS = [[1366, 676], [1190, 560], [1920, 860], [2560, 1300], [1000, 640], [820, 700], [412, 617], [360, 520], [320, 440]] as const;
const lay = (page: Page, w: number, h: number): Shelf => { const l = page.lay(w, h, () => 120); l.wide = w; return l; };

test('one dot for each of us, and I am the first', () => {
  for (const outer of [330, 194, 148]) {
    const { dots, gap } = crowd(500, 400, outer * .24, outer); assert.equal(dots.length, 1600); assert.ok(gap > 3.5);
    for (const [x, y] of dots) { const r = Math.hypot(x - 500, y - 395); assert.ok(r >= outer * .24 - 1 && r <= outer + 1 && y <= 396, 'nobody sits in the fire or under the line'); }
    assert.ok(Math.hypot(dots[0]![0] - 500, dots[0]![1] - 395) <= Math.min(...dots.map(([x, y]) => Math.hypot(x - 500, y - 395))) + .01); // closest to the fire
  }
});

test('Community, Security, Socials, Contact and Writing fit every screen', () => {
  const pages: Record<string, [Page, number]> = { community: [communityPage(people), 9], security: [securityPage(), 5], socials: [kitesPage(kites), 8], contact: [mailPage, 1], writing: [pencilPage, 1] };
  for (const [name, [page, many]] of Object.entries(pages)) for (const [w, h] of SCREENS) {
    const l = lay(page, w, h), at = `${name} ${w}x${h}`; assert.ok(l.spots.filter((s) => s.id !== 'fire').length === many, at); assert.doesNotMatch(page.art(l), /NaN|undefined|Infinity/, at);
    for (const s of l.spots) assert.ok(s.x - 40 * l.size > 0 && s.x + 40 * l.size < w && s.y > 60 && s.y < l.tall, `${at}: ${s.id} at ${Math.round(s.x)}, ${Math.round(s.y)}`);
    for (const a of l.spots) for (const b of l.spots) if (a.id < b.id && Math.abs(a.y - b.y) < 60) assert.ok(Math.abs(a.x - b.x) > 90 * l.size, `${at}: ${a.id} and ${b.id} are too close`);
  }
});

test('whatever a talk or a repo is called, it stays text', () => {
  const evil = '<img src=x onerror=alert(1)>', html = entries(together([{ title: evil, where: evil, when: '', about: evil }])) + kiteHTML([{ id: 'github', name: 'GitHub', who: evil, what: evil, to: 'https://github.com/"onmouseover="x' }]);
  assert.doesNotMatch(html, /<img|"onmouseover="/); assert.equal(esc(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
  assert.match(kiteHTML([{ id: 'x', name: 'X', who: '@me', what: '', to: 'https://x.com/me' }]), /target="_blank" rel="noopener"/);
});

test('every threat says what stops it, and every two-minute read has a drawing', () => {
  for (const t of THREATS) assert.match(t.text, /Could go wrong:.*What stops it:/);
  for (const n of ITEMS['projects']!) assert.match(icon(n), /^<svg.*class="ink"/);
});
