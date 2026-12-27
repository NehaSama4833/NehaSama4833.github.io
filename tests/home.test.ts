import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BRIEFS, PROJ, RUNS } from '../src/catalog.ts';
import { FOUND, dots, tries } from '../src/home.ts';
import { NOTES } from '../src/notes.ts';
import { overload } from '../src/overload.ts';
import { PAGES } from '../src/pages.ts';

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const count = (s: string, c: string) => [...s].filter((x) => x === c).length;
const known = (to: string): string => {
  const [, view, name] = to.split('/') as [string, string, string];
  return view === 'projects' ? [...PROJ.flatMap(({ items }) => items).find(([n]) => n === name)!.flat(), JSON.stringify(NOTES[name])].join(' ') : JSON.stringify(BRIEFS[name]);
};

test('every number on the home page is one the project itself says', () => {
  for (const f of FOUND) {
    assert.ok(PAGES.some((p) => p.path === f.to), f.to);
    const says = known(f.to);
    if (f.of !== 100) assert.ok(says.includes(String(f.of)), `${f.to}: ${f.of}`);
    for (const n of `${f.head} ${f.text}`.match(/\d+/g) ?? []) assert.ok(n === '100' || new RegExp(`(?<!\\d)${n}(?!\\d)`).test(says), `${f.to}: ${n} is not in the project`);
  }
  assert.equal(PROJ.flatMap(({ items }) => items).length + 1, 15); assert.equal(RUNS.length, 9); // "All 15 projects", "All 9 experiments"
});

test('there are exactly as many dots and crosses as it says', () => {
  for (const f of FOUND) { const t = tries(f); assert.equal(t.length, f.of); assert.equal(count(t, 'x'), f.bad); assert.equal(tries(f), t); }
  const svg = dots('..x.o', 3); assert.equal(svg.match(/<circle/g)!.length, 4); assert.equal(svg.match(/class="cross"/g)!.length, 1); assert.equal(svg.match(/class="ring"/g)!.length, 1);
});

test('the queue behaves like the real one', () => {
  const calm = overload(1), busy = overload(12);
  assert.ok(calm.waiting < 1 && calm.truth / calm.closed < 1.2); assert.ok(busy.truth > 15 && busy.truth < 22 && busy.closed < 1.5 && busy.waiting > 70);
  assert.ok(overload(14).waiting <= 110, 'more people than there are dots');
  const said = known('/projects/plumbline/'); assert.ok(said.includes('18.5') && said.includes('1.3'));
});

test('a story for the Community page and the timeline, not the first thing people see', () => {
  for (const f of ['index.html', 'src/home.ts', 'README.md']) assert.ok(!/1[,.]?600/.test(read(f)), f);
  assert.match(read('nyx/fact-sheet.md'), /1,600\+ members/); assert.match(read('src/app.js'), /repeat\(1600\)/);
});
