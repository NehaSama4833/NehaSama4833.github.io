import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../src/pages.ts';
import { draw } from '../src/line.ts';
import { shelf, shelfHTML } from '../src/shelf.ts';
import { PROJECTS } from '../src/things.ts';

test('every project has its own drawing and a link to its notebook', () => {
  assert.deepEqual(Object.keys(PROJECTS).sort(), [...ITEMS['projects']!].sort());
  assert.deepEqual([...shelfHTML().matchAll(/data-r="([^"]+)" href="\/projects\/([^"]+)\/"/g)].map(([, name, to]) => [name, to]).sort(), ITEMS['projects']!.map((n) => [n, n.toLowerCase()]).sort());
  assert.equal(new Set(Object.values(PROJECTS).map((t) => t.line)).size, ITEMS['projects']!.length);
});

test('the projects stand next to each other, with room for their names, on every screen', () => {
  for (const [w, h] of [[1366, 676], [1920, 860], [2560, 1200], [1100, 660], [1000, 640], [821, 600], [760, 600], [740, 250], [412, 617], [390, 720], [360, 520], [320, 440]] as const) {
    const l = shelf(w, h), name = `${w}x${h}`; assert.equal(l.spots.length, 15); assert.doesNotMatch(draw(l, PROJECTS), /NaN|undefined/); assert.ok(l.size > .5, `${name}: too small`);
    for (const s of l.spots) assert.ok(s.x - 56 * l.size > 0 && s.x + 56 * l.size < w && s.y - 121 * l.size > 0 && s.y + 60 < l.tall, `${name}: ${s.id} at ${Math.round(s.x)}, ${Math.round(s.y)}`);
    for (const a of l.spots) for (const b of l.spots) if (a.id < b.id) assert.ok(a.y === b.y ? Math.abs(a.x - b.x) > 112 * l.size : Math.abs(a.y - b.y) > 120 * l.size + 40, `${name}: ${a.id} and ${b.id} are too close`);
  }
});
