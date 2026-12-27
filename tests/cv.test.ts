import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIMELINE } from '../src/career.ts';
import { cvPage, stairs, stepItem, steps } from '../src/cv.ts';
import { ledges } from '../src/shelf.ts';
import { STEPS } from '../src/things.ts';

const all = steps(TIMELINE.map((s) => s.to!)), ids = all.map((s) => s.art);

test('every step has its own drawing and its words', () => {
  assert.equal(all.length, TIMELINE.length + 1); assert.equal(new Set(ids).size, ids.length); for (const id of ids) assert.ok(STEPS[id], id);
  assert.equal(all.at(-1)!.what, 'Diploma in Computer Engineering'); // where it all starts
  for (const s of all) { const html = stepItem(s); assert.ok(html.includes(s.more) && html.includes(s.when), s.what); assert.equal(html.startsWith('<a'), !!s.to); if (s.to?.startsWith('http')) assert.match(html, /rel="noopener"/); }
  assert.ok(!steps([]).some((s) => s.art === 'puzzle'), 'a pull request that GitHub does not show any more is gone');
});

test('the stairs go up, and only the last step is dotted', () => {
  for (const [w, h] of [[1366, 676], [1200, 550], [1920, 849], [2560, 1300]] as const) for (const list of [ids, ids.filter((x) => x !== 'puzzle')]) {
    const l = stairs(list, w, h), name = `${w}x${h}`; assert.doesNotMatch(cvPage(all).art(l), /NaN|undefined/); assert.equal(l.spots.length, list.length); assert.equal(l.spots.at(-1)!.id, 'door');
    l.spots.forEach((s, i) => { const next = l.spots[i + 1]; if (next) { assert.ok(next.y <= s.y - 26 && next.x > s.x, `${name}: ${next.id} is not a step up`); assert.ok(next.x - s.x > 112 * l.size, `${name}: ${s.id} is too wide`); } assert.ok(s.y - 118 * l.size > 0 && s.y + 130 < l.tall && s.x + 56 * l.size < w, `${name}: ${s.id} doesn't fit`); });
    const high = (d: string) => Math.min(...[...d.matchAll(/V([\d.]+)/g)].map((m) => +m[1]!)); assert.ok(high(l.open) < high(l.path)); // the dotted part is on top
    const words = Math.min(w * .41, 640) + Math.min(40, w * .027); // how far the words in the free corner reach
    for (const s of l.spots) if (s.x - 56 * l.size < words) assert.ok(s.y - 118 * l.size > (w > 1500 ? 200 : 172), `${name}: ${s.id} runs into the words`);
  }
});

test('on a phone the newest step is on top, and long words push the next one down', () => {
  const plain = ledges(ids, 412, () => 80, { dotted: true }), long = ledges(ids, 320, (id) => (id === 'match' ? 170 : 80), { dotted: true });
  assert.equal(plain.spots[0]!.id, 'door'); assert.equal(plain.spots.at(-1)!.id, 'cap');
  const gap = (l: typeof plain, id: string) => { const i = l.spots.findIndex((s) => s.id === id); return l.spots[i + 1]!.y - l.spots[i]!.y; };
  assert.equal(gap(plain, 'match'), 112); assert.equal(gap(long, 'match'), 190); assert.doesNotMatch(long.path + long.open + long.road, /NaN|undefined/);
});
