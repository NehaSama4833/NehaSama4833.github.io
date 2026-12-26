import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENTRIES, find } from '../src/find.ts';
import { PAGES } from '../src/pages.ts';

const first = (q: string) => find(q)[0]?.label;

test('every page can be found by its own name', () => {
  assert.equal(ENTRIES.filter((e) => e.path).length, PAGES.length);
  for (const e of ENTRIES) assert.ok(find(e.label).some((f) => f.label === e.label), e.label);
});

test('people type what they mean, not what it is called', () => {
  assert.equal(first('plumb'), 'plumbline'); assert.equal(first('resume'), 'Résumé'); assert.equal(first('dark'), 'Night mode');
  assert.ok(find('prompt injection').some((e) => e.label === 'flowguard')); assert.ok(find('batch size').some((e) => e.label === 'yuragi')); assert.ok(find('hire').some((e) => e.label === 'Check a job ad'));
  assert.ok(find('cv').some((e) => e.label === 'Download the résumé'));
});

test('nothing typed gives a few good places to start, nonsense gives nothing', () => { assert.equal(find('  ').length, 6); assert.ok(find('').every(Boolean)); assert.deepEqual(find('xqzzt'), []); });
