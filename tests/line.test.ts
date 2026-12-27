import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { PAGES } from '../src/pages.ts';
import { draw, layout } from '../src/line.ts';
import { THINGS } from '../src/things.ts';

const at = (f: string) => new URL(`../${f}`, import.meta.url), read = (f: string) => readFileSync(at(f), 'utf8');

test('there is one thing on the line for every page in the menu', () => {
  const menu = [...read('index.html').matchAll(/class="ctr" data-id="([a-z]+)" href="([^"]+)"/g)];
  assert.deepEqual(menu.map(([, id]) => id).sort(), Object.keys(THINGS).sort());
  for (const [, id, to] of menu) { assert.equal(to, `/${id}/`); assert.ok(PAGES.some((p) => p.path === to), to); }
  assert.deepEqual(menu.slice(0, 3).map(([, id]) => id), ['projects', 'research', 'resume']); // what a recruiter wants to see first
});

test('the things stand on the page, next to each other, on every screen', () => {
  for (const [w, h, top] of [[1366, 768, 300], [1920, 960, 380], [2560, 1300, 420], [900, 700, 260], [1280, 600, 230], [412, 738, 190], [390, 844, 200], [360, 640, 195], [320, 568, 215]] as const) {
    const l = layout(w, h, top), name = `${w}x${h}`;
    assert.equal(l.spots.length, 7); assert.doesNotMatch(draw(l), /NaN|undefined/);
    for (const s of l.spots) assert.ok(s.x - 45 * l.size > 0 && s.x + 45 * l.size < w && s.y < h - 40 && s.y - 140 * l.size > (w > 820 ? 0 : top - 30), `${name}: ${s.id} at ${Math.round(s.x)}, ${Math.round(s.y)}`);
    for (const a of l.spots) for (const b of l.spots) if (a.id < b.id && Math.abs(a.y - b.y) < 30) assert.ok(Math.abs(a.x - b.x) > 88 * l.size, `${name}: ${a.id} and ${b.id} are too close`);
  }
});

test('Nyx is a puppet: small pictures, and no 3D engine that keeps laptops busy', () => {
  const parts = [...read('src/nyx.ts').matchAll(/(\w+): \[[-\d., ]+\]/g)].map(([, n]) => `public/nyx/${n}.webp`); assert.equal(parts.length, 8);
  for (const p of parts) assert.ok(existsSync(at(p)), p);
  assert.ok(parts.reduce((n, p) => n + statSync(at(p)).size, 0) < 40_000);
  assert.doesNotMatch(read('package.json'), /"three"/);
});

test('nothing on the page keeps moving where nobody can see it', () => {
  const css = ['base', 'home', 'notebook'].map((f) => read(`src/styles/${f}.css`)).join(''); // a drifting background once painted the whole screen again and again
  assert.doesNotMatch(css, /@keyframes[^{]*\{[^@]*background-position/); assert.doesNotMatch(read('index.html'), /id="stars"/);
});

test('a story for the Community page and the timeline, not the first thing people see', () => {
  for (const f of ['index.html', 'src/line.ts', 'README.md']) assert.ok(!/1[,.]?600/.test(read(f)), f);
  assert.match(read('nyx/fact-sheet.md'), /1,600\+ members/); assert.match(read('src/more.ts'), /many = 1600/);
});
