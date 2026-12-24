import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, routeHash } from '../src/route.ts';

const items = { projects: ['plumbline', 'Routewise'], research: ['yuragi-'], contact: [] };
const home = { view: null, item: null };

test('sections and the things inside them have an address', () => {
  assert.deepEqual(parseRoute('#research', items), { view: 'research', item: null });
  assert.deepEqual(parseRoute('#projects/plumbline', items), { view: 'projects', item: 'plumbline' });
});

test('every address reads back to where it came from', () => {
  for (const [view, names] of Object.entries(items)) for (const item of [null, ...names]) {
    assert.deepEqual(parseRoute(routeHash({ view, item }), items), { view, item });
  }
  assert.equal(routeHash(home), '');
});

test('capitals, encoding and a leading slash are forgiven', () => {
  assert.deepEqual(parseRoute('#/Projects/ROUTEWISE', items), { view: 'projects', item: 'Routewise' });
  assert.deepEqual(parseRoute('#projects%2Fplumbline', items), { view: 'projects', item: 'plumbline' });
});

test('an unknown item opens its section, and an unknown section opens home', () => {
  assert.deepEqual(parseRoute('#projects/nope', items), { view: 'projects', item: null });
  assert.deepEqual(parseRoute('#projects/plumbline/extra', items), { view: 'projects', item: null });
  assert.deepEqual(parseRoute('#nope', items), home);
  assert.deepEqual(parseRoute('', items), home);
});

test('hostile or broken text never opens anything', () => {
  for (const hash of ['#__proto__', '#constructor/name', '#toString', '#%E0%A4%A', '#"><img src=x onerror=alert(1)>', '#' + '/'.repeat(5000)]) {
    assert.deepEqual(parseRoute(hash, items), home, hash.slice(0, 40));
  }
});
