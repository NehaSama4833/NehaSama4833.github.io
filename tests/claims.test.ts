import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLAIMS, checkAll, check, repoOf } from '../scripts/claims.ts';
import { text } from '../scripts/pages.ts';
import { PAGES } from '../src/pages.ts';
import { NOTES } from '../src/notes.ts';
import { RUNS } from '../src/catalog.ts';

const read = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const pages = new Map(PAGES.filter((p) => p.item).map((p) => [p.item!, read(text(p))]));

test('every number that gets checked really stands on the site', () => {
  for (const { on, says } of CLAIMS) assert.ok(pages.get(on)?.includes(says), `"${says}" is not on the page of ${on}`);
});

test('every finished project and study with a result has something to check', () => {
  const checked = new Set(CLAIMS.map((c) => c.on));
  for (const [name, note] of Object.entries(NOTES)) if (note.bars && name !== 'pod-neha') assert.ok(checked.has(name), name);
  for (const [name, status] of RUNS) if (status === 'ok') assert.ok(checked.has(name), name);
  assert.equal(repoOf('yuragi-'), 'yuragi-');
});

test('a number that changed in the repo is noticed, rounding is not', () => {
  const claim = CLAIMS.find((c) => c.on === 'mihari' && c.says === '21.5%')!, row = (x: string) => `| naive peeking (z>1.645 every look) | ${x}% (6.0) | 99.9% (3.5) |`;
  assert.equal(check(claim, row('21.5')), null);
  assert.equal(check(claim, row('21.47')), null);
  assert.match(check(claim, row('23.1')) ?? '', /the site says "21\.5%", results\/report\.md says 23\.1/);
  assert.match(check(claim, 'a new report without that table') ?? '', /doesn't have that number any more/);
});

test('ranges, shares and averages are worked out from the raw runs', () => {
  const claim = (on: string, says: string) => CLAIMS.find((c) => c.on === on && c.says === says)!;
  assert.equal(check(claim('faultline', '84–89%'), 'no_retry             success [0.89, 0.841, 0.853] | x'), null);
  assert.match(check(claim('faultline', '84–89%'), 'no_retry             success [0.89, 0.741, 0.853] | x') ?? '', /says 74\.1 and 89/);
  assert.equal(check(claim('flowguard', '190/195'), '| information-flow control (block) | 25/30 | 0.00 | 5/195 (3%) |'), null);
  assert.equal(check(claim('sukima', '262'), '## transformer\n| 1x1 | 16 | 260 / 263 | 60.4 |'), null);
});

test('the site and the readme say how many numbers are checked, and they count right', async () => {
  const { readFileSync } = await import('node:fs'), readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  assert.ok(pages.get('pod-neha')?.includes(`${CLAIMS.length} of my own numbers`));
  assert.ok(readme.includes(`${CLAIMS.length} numbers, ${new Set(CLAIMS.map((c) => repoOf(c.on))).size} repos`));
});

test('the home page says what is really going on, and nobody shows off', async () => {
  const { readFileSync, readdirSync } = await import('node:fs'), { RUNS } = await import('../src/catalog.ts'), { TIMELINE } = await import('../src/career.ts');
  const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), home = read('index.html');
  assert.equal(RUNS.filter(([, status]) => status === 'run').length, 2); assert.match(home, /<b>running<\/b> two experiments/);
  assert.equal(home.match(/data-until="([^"]+)"/)![1], TIMELINE.find((s) => s.kind === 'exam')!.when);
  // no member counts: not on a page, not in what Nyx knows
  for (const f of ['index.html', 'nyx/fact-sheet.md', 'README.md', ...readdirSync(new URL('../src/', import.meta.url)).filter((n) => /\.(ts|js)$/.test(n) && n !== 'nyx-3d.js').map((n) => `src/${n}`)]) assert.ok(!/1[,.]?600(?:\+| (?:people|members|students))|\bmembers led\b/.test(read(f)), f);
});

test('a busy GitHub gets a second and a third chance, and never more than four requests at once', async () => {
  const tries = new Map<string, number>(); let now = 0, most = 0;
  const busy = await checkAll(async (url) => { now++; most = Math.max(most, now); await new Promise((r) => setTimeout(r, 1)); now--; const n = (tries.get(url) ?? 0) + 1; tries.set(url, n); if (n < 3) throw new Error('429'); return ''; }, 1);
  assert.deepEqual(busy.missing, []); assert.ok(most <= 4, `${most} at once`);
  const gone = await checkAll(async () => { throw new Error('404'); }, 1);
  assert.equal(gone.missing.length, tries.size); assert.deepEqual(gone.wrong, []); // can't be reached is not the same as wrong
});
