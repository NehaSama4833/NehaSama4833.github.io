import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PAGES } from '../src/pages.ts';
import { LAYERS } from '../src/world.js';

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the stack has one layer for every page in the menu, in the same order', () => {
  const menu = [...read('index.html').matchAll(/class="ctr" data-id="([a-z]+)" href="([^"]+)"/g)];
  assert.deepEqual(LAYERS.map((l: { id: string }) => l.id), menu.map(([, id]) => id));
  for (const [, id, to] of menu) { assert.equal(to, `/${id}/`); assert.ok(PAGES.some((p) => p.path === to), to); }
  assert.deepEqual(menu.slice(0, 3).map(([, id]) => id), ['projects', 'research', 'resume']); // what a recruiter wants to see first
});

test('a story for the Community page and the timeline, not the first thing people see', () => {
  for (const f of ['index.html', 'src/world.js', 'README.md']) assert.ok(!/1[,.]?600/.test(read(f)), f);
  assert.match(read('nyx/fact-sheet.md'), /1,600\+ members/); assert.match(read('src/app.js'), /repeat\(1600\)/);
});
