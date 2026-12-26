import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openSource, readOpenSource, stillTrue } from '../src/open-source.ts';

const sheet = readFileSync(new URL('../nyx/fact-sheet.md', import.meta.url), 'utf8');
const issue = (...who: string[]) => ({ state: 'open', assignees: who.map((login) => ({ login })) });

test('what GitHub answers is read the right way', () => {
  assert.deepEqual(readOpenSource({ state: 'open', merged: false }, issue('someone', 'me'), 'me'), { pull: 'open', assigned: true });
  assert.deepEqual(readOpenSource({ state: 'closed', merged: true }, issue('someone'), 'me'), { pull: 'merged', assigned: false });
  assert.deepEqual(readOpenSource({ state: 'closed', merged: false }, { ...issue('me'), state: 'closed' }, 'me'), { pull: 'closed', assigned: false });
  assert.deepEqual(readOpenSource(null, { message: 'rate limit' }, 'me'), { pull: null, assigned: null });
});

test('a line that is not true any more leaves the site, and Nyx forgets it', () => {
  assert.equal(openSource(null).length, 2); // GitHub couldn't be asked: nothing changes
  assert.deepEqual(openSource({ pull: 'closed', assigned: false }), []);
  assert.match(openSource({ pull: 'merged', assigned: null })[0]!.what, /merged$/);
  assert.equal(stillTrue(sheet, { pull: 'open', assigned: true }), sheet); assert.equal(stillTrue(sheet), sheet);
  assert.doesNotMatch(stillTrue(sheet, { pull: 'merged', assigned: true }), /#3285/); assert.match(stillTrue(sheet, { pull: 'merged', assigned: true }), /#3895/);
  assert.doesNotMatch(stillTrue(sheet, { pull: 'open', assigned: false }), /#3895/);
});
