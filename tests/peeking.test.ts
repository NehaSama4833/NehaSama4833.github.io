import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rollbacks } from '../src/peeking.ts';

const all = rollbacks(), at = (looks: number) => all[looks - 1]!, close = (a: number, percent: number, points: number, what: string) => assert.ok(Math.abs(100 * a - percent) < points, `${what}: measured ${percent}%, here ${(100 * a).toFixed(1)}%`);

test('the version in the notebook agrees with the real experiment (mihari, results/report.md)', () => {
  for (const [looks, percent] of [[1, 4.9], [2, 7.9], [5, 12.9], [10, 17.5], [20, 21.7]] as const) close(at(looks).naive, percent, 1.2, `naive peeking, ${looks} looks`);
  close(at(20).once, 5.1, 0.8, 'one test at the end');
  close(at(20).calibrated, 5.1, 0.8, 'calibrated');
  close(at(20).mixture, 0.6, 0.4, 'mixture SPRT');
});

test('one look is one look, and more looks never mean fewer rollbacks', () => {
  assert.equal(at(1).naive, at(1).once);
  for (let n = 2; n <= 20; n++) for (const rule of ['naive', 'calibrated', 'mixture'] as const) assert.ok(at(n)[rule] >= at(n - 1)[rule]);
});
