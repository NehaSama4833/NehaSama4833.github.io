import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SKILLS, TIMELINE, ahead, month } from '../src/career.ts';
import { PAGES } from '../src/pages.ts';

const sheet = readFileSync(new URL('../nyx/fact-sheet.md', import.meta.url), 'utf8');
const real = (to: string) => (to.startsWith('/') ? PAGES.some((p) => p.path === to) : /^https:\/\/github\.com\/(NehaSama4833|llm-d)\//.test(to));

test('the timeline is newest first, has real months and links that exist', () => {
  for (const s of TIMELINE) { assert.match(s.when, /^20\d\d-(0[1-9]|1[0-2])$/); if (s.to) assert.ok(real(s.to), s.to); }
  assert.deepEqual(TIMELINE.map((s) => s.when), [...TIMELINE.map((s) => s.when)].sort().reverse());
});

test('nothing is announced before it has happened, except that she is looking for an internship', () => {
  const now = new Date();
  for (const s of TIMELINE) if (s.kind !== 'next') assert.ok(!ahead(s.when, now), `"${s.what}" is still ahead. Neha tells people once it is done.`);
  assert.deepEqual(TIMELINE.filter((s) => s.kind === 'next').map((s) => s.to), ['/contact/']);
  for (const l of sheet.split('\n')) if (l.startsWith('- ')) assert.ok(!/\b(?:upcoming|will (?:present|speak|give|take)|is taking the|is next)\b/i.test(l), l);

  assert.ok(ahead('2027-02', new Date('2026-12-26')) && !ahead('2026-12', new Date('2026-12-26')) && !ahead('2027-02', new Date('2027-02-01')));
  assert.equal(month('2026-04'), 'Apr 2026');
});

test('the timeline agrees with the fact sheet', () => {
  assert.match(sheet, /with zero members in February 2026/);
  const lead = TIMELINE.find((s) => s.kind === 'lead')!; assert.equal(lead.when, '2026-02');
  assert.match(sheet, /AWKUM, Pakistan, in November 2026/);
});

test('every place a skill points at is on the fact sheet, and exists', () => {
  const used = sheet.split('## where she used what')[1]!.split('\n## ')[0]!;
  for (const [skill, places] of SKILLS) for (const [name, to] of places) {
    assert.ok(real(to), to);
    const line = used.split('\n').find((l) => l.startsWith(`- ${skill} shows up`)); assert.ok(line, `no fact for ${skill}`);
    const word = /^\/projects\/$|^\/research\/$/.test(to) ? 'every project and study' : to === '/projects/pod-neha/' ? 'this website' : to.includes('llm-d') ? 'llm-d' : name.split(',')[0]!;
    assert.ok(line.toLowerCase().includes(word.toLowerCase()), `${skill}: "${name}" is not in "${line}"`);
  }
});
