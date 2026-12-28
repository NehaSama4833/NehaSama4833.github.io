import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compare, fingerprint, mark, open, OTHERS, paper, share, verdict, versions } from '../nyx/gate.ts';

const file = readFileSync(new URL('../nyx/brain.bin', import.meta.url)), all = versions(), live = all.filter((v) => v.status === 'live');

test('the brain in this repo is the version that passed the release gate', () => {
  assert.equal(live.length, 1, 'exactly one version is live');
  assert.equal(live[0]!.brain, fingerprint(file), 'this brain was never graded. Run: node nyx/gate.ts --release v4 "what changed"');
  assert.equal(live[0]!.invented.found, 0);
  const before = all.find((v) => v.version === live[0]!.gate?.against);
  if (before) assert.equal(verdict(before, live[0]!.results, live[0]!.invented, live[0]!).passed, true);
});

test('the grades on file are real: some of them get marked again', () => {
  const nyx = open(file), questions = paper('fresh');
  assert.equal(live[0]!.results.length, questions.length);
  questions.forEach((q, i) => { if (i % 12 === 0) assert.equal(mark(nyx, q), live[0]!.results[i], q.q); });
  for (const [key, [name]] of Object.entries(OTHERS)) paper(name).forEach((q, i) => { if (i % 6 === 0) assert.equal(mark(nyx, q), live[0]![key as keyof typeof OTHERS]?.[i], q.q); });
});

test('what the site and the model card say about her is what the registry says', () => {
  const { results, thinking = '', herself = '', people = '', invented } = live[0]!, one = (r: string, c = 'r') => (100 * share(r, c)).toFixed(1), app = readFileSync(new URL('../src/catalog.ts', import.meta.url), 'utf8'), card = readFileSync(new URL('../nyx/README.md', import.meta.url), 'utf8');
  assert.ok(app.includes(`${Math.round(100 * share(results, 'r'))}% right on questions she had never seen, and ${invented.found} of ${invented.answers} answers made up.`));
  assert.ok(card.includes(`| ${one(results)}% | ${one(results, 'a')}% | ${one(results, 'w')}% |`), 'fresh paper');
  assert.ok(card.includes(`| ${one(thinking)}% | ${one(thinking, 'a')}% | ${one(thinking, 'w')}% |`), 'thinking paper');
  assert.ok(card.includes(`| ${one(herself)}% | ${one(herself, 'a')}% | ${one(herself, 'w')}% |`), 'the paper about herself');
  assert.ok(card.includes(`| ${one(people)}% | ${one(people, 'a')}% | ${one(people, 'w')}% |`), 'the paper with questions from X');
  assert.ok(readFileSync(new URL('../nyx/fact-sheet.md', import.meta.url), 'utf8').includes(`got ${one(results)}% right and asked back on ${one(results, 'a')}%`), 'what she says about her own score');
  assert.ok(card.includes(`a separate check of ${invented.answers} answers`));
});

test('luck passes, a real drop does not', () => {
  const was = 'r'.repeat(200) + 'w'.repeat(31), now = (lost: number, won: number) => 'w'.repeat(lost) + 'r'.repeat(200 - lost) + 'r'.repeat(won) + 'w'.repeat(31 - won);
  assert.deepEqual(compare(was, was), { better: 0, worse: 0, luck: 1 });
  assert.ok(compare(was, now(6, 2)).luck > 0.05);  // 6 worse and 2 better happens by luck one time in seven
  assert.ok(compare(was, now(20, 4)).luck < 0.01);
  const v = { ...live[0]!, results: was };
  assert.equal(verdict(v, now(6, 2), { found: 0 }).passed, true);
  assert.equal(verdict(v, now(20, 4), { found: 0 }).passed, false);
  assert.equal(verdict(v, now(0, 31), { found: 1 }).passed, false, 'one made-up answer blocks it, however good the score');
  assert.equal(verdict({ ...v, results: 'w'.repeat(231) }, 'r'.repeat(180) + 'w'.repeat(51), { found: 0 }).passed, false, 'under 80% never goes live');
  assert.equal(verdict(v, now(6, 2), { found: 0 }, { thinking: 'r'.repeat(70) + 'w'.repeat(30) }).passed, false, 'bad at thinking blocks it, too');
  assert.throws(() => compare('rr', 'rrr'));
  assert.equal(share('rraw', 'r'), 0.5);
});
