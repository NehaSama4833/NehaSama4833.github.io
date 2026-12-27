import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rider, rope } from '../src/pull.ts';

const play = (calm = false) => {
  const r = rope(260, calm), things = [100, 130, 160].map((at) => rider(at)), tick = (hand: Parameters<typeof r.tick>[0], times: number) => { for (let i = 0; i < times; i++) { r.tick(hand); for (const t of things) t.tick(r); } };
  return { r, things, tick };
};

test('pull the line and the loss goes up, let go and it goes down eventually', () => {
  const { r, things, tick } = play(); assert.equal(r.loss(), 0);
  tick({ at: 130, x: 0, y: -200 }, 480); const held = r.loss();
  assert.ok(held > .5, `loss ${held}`); assert.ok(Math.abs(r.y[130]! + 200) < 1, 'the line follows the hand'); assert.equal(r.y[0], 0); // the left end is nailed down
  assert.ok(r.loss() === r.y.reduce((n, y, i) => n + y * y + r.x[i]! ** 2, 0) / 260 / 2500, 'the number is the real mean squared error');
  for (const t of things) assert.ok(Math.abs(t.y - r.y[t.at]!) < 1, 'held still, everything lies on the line');
  let high = 0; for (let i = 0; i < 240; i++) { tick(null, 1); high = Math.min(high, things[1]!.y - r.y[130]!); }
  assert.ok(high < -20 && high > -330, `thrown ${high}`);
  tick(null, 240 * 7); assert.ok(r.still() && things.every((t) => t.still()), 'and then it is quiet again'); assert.ok(r.loss() < 1e-4);
});

test('nothing explodes, however wildly someone pulls', () => {
  const { r, things, tick } = play();
  for (let i = 0; i < 400; i++) tick({ at: 1 + ((i * 37) % 258), x: i % 2 ? 250 : -250, y: i % 3 ? -250 : 250 }, 5);
  for (const d of [...r.x, ...r.y, ...things.map((t) => t.y)]) assert.ok(Math.abs(d) < 900, String(d));
  for (const t of things) assert.ok(Math.abs(t.turn) <= 26);
  tick(null, 240 * 9); assert.ok(r.still());
});

test('for people who asked for less motion it just goes back', () => {
  const { r, tick } = play(true); tick({ at: 130, x: 0, y: -200 }, 480); let past = 0; for (let i = 0; i < 1200; i++) { tick(null, 1); past = Math.max(past, r.y[130]!); }
  assert.ok(past < 30, `swings ${past}`); assert.ok(r.loss() < .01);
});
