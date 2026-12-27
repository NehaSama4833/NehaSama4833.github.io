import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../src/pages.ts';
import { draw } from '../src/line.ts';
import { PROJECT_PLAN, projectItem } from '../src/projects.ts';
import { RESEARCH_PLAN, bars, studyItem } from '../src/research.ts';
import { shelf, shelfHTML } from '../src/shelf.ts';
import { BRIEFS, RUNS } from '../src/catalog.ts';
import { PROJECTS } from '../src/things.ts';

test('every project has its own drawing and a link to its notebook', () => {
  assert.deepEqual(Object.keys(PROJECTS).sort(), [...ITEMS['projects']!].sort());
  assert.deepEqual([...shelfHTML(PROJECT_PLAN, projectItem).matchAll(/data-r="([^"]+)" href="\/projects\/([^"]+)\/"/g)].map(([, name, to]) => [name, to]).sort(), ITEMS['projects']!.map((n) => [n, n.toLowerCase()]).sort());
  assert.equal(new Set(Object.values(PROJECTS).map((t) => t.line)).size, ITEMS['projects']!.length);
});

test('the projects stand next to each other, with room for their names, on every screen', () => {
  for (const [w, h] of [[1366, 676], [1920, 860], [2560, 1200], [1100, 660], [1000, 640], [821, 600], [760, 600], [740, 250], [412, 617], [390, 720], [360, 520], [320, 440]] as const) {
    const l = shelf(PROJECT_PLAN, w, h), name = `${w}x${h}`; assert.equal(l.spots.length, 15); assert.doesNotMatch(draw(l, PROJECTS), /NaN|undefined/); assert.ok(l.size > .5, `${name}: too small`);
    for (const s of l.spots) assert.ok(s.x - 56 * l.size > 0 && s.x + 56 * l.size < w && s.y - 121 * l.size > 0 && s.y + 60 < l.tall, `${name}: ${s.id} at ${Math.round(s.x)}, ${Math.round(s.y)}`);
    for (const a of l.spots) for (const b of l.spots) if (a.id < b.id) assert.ok(a.y === b.y ? Math.abs(a.x - b.x) > 112 * l.size : Math.abs(a.y - b.y) > 120 * l.size + 40, `${name}: ${a.id} and ${b.id} are too close`);
  }
});

test('every study is on the line, and the bars are the real numbers', () => {
  assert.deepEqual([...shelfHTML(RESEARCH_PLAN, studyItem).matchAll(/data-r="([^"]+)" href="\/research\/[^"]+\/"/g)].map(([, n]) => n).sort(), RUNS.map(([n]) => n).sort());
  for (const [w, h] of [[1366, 676], [1920, 860], [1100, 660], [1000, 640], [412, 617], [320, 440]] as const) {
    const l = shelf(RESEARCH_PLAN, w, h), name = `${w}x${h}`, drawn = RESEARCH_PLAN.art(l); assert.equal(l.spots.length, 9); assert.doesNotMatch(drawn, /NaN|undefined/);
    for (const [id, state] of RUNS) {
      const s = l.spots.find((x) => x.id === id)!, all = bars(id, s.x, s.y, l.size), real = (BRIEFS[id]!.bars ?? []).map(([, v]) => v), max = Math.max(...real);
      assert.equal(all.length, state === 'run' ? 0 : real.length, id); // nothing is drawn before there are numbers
      all.forEach((b, i) => { assert.ok(Math.abs((s.y - b.top) / (90 * l.size) - real[i]! / max) < 1e-9, `${id}: bar ${i} has the wrong height`); assert.ok(b.left > 0 && b.right < w, `${name}: ${id} sticks out`); });
      if (state === 'ok') assert.ok(all.some((b) => b.main), `${id}: no bar to look at`);
    }
    const ends = [...l.road.matchAll(/([-\d.]+) ([-\d.]+)(?=C|$)/g)].map((m) => [Number(m[1]), Number(m[2])]); // Nyx walks back or forth in a row, never both
    for (let i = 2; i < ends.length; i++) { const [p, q, r] = [ends[i - 2]!, ends[i - 1]!, ends[i]!]; if (Math.abs(p[1]! - q[1]!) < 1 && Math.abs(q[1]! - r[1]!) < 1) assert.ok((q[0]! - p[0]!) * (r[0]! - q[0]!) > 0, `${name}: her way doubles back at ${q}`); }
    assert.match(l.open, /^M[\d. ]+L[\d. ]+/); assert.ok(drawn.includes('class="ink open"'));
  }
});
