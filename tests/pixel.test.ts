import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const file = (name: string) => readFileSync(new URL(`../${name}`, import.meta.url)).toString();

test('the whole calculation happens on a surface of 1 x 1', () => {
  const src = file('src/pixel/pixel.js');
  assert.ok(src.includes('one = sheet(1, 1, depth, 2)') && src.includes('this.one = surface(one)') && src.includes('g.viewport(0, 0, 1, 1)'));
  assert.ok(src.includes('dirt = { much: 0 }'), 'the pixel starts clean');
});

test('the pixel page has nothing inline', () => assert.ok(!/style=|<script>/.test(file('pixel/index.html'))));
