import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkLive, checkTalks, checkRepoUrl, checkMediumUrl, cleanText, parseMediumRss, ContractError } from '../scripts/contract.ts';
import type { Live } from '../scripts/contract.ts';

const good = (): Live => ({
  syncedAt: '2026-12-19T00:00:00Z',
  github: { publicRepos: 56, createdDates: ['2026-10-31', '2026-11-06'], portfolio: [{ name: 'hedgecheck', description: 'x', language: 'Python', url: 'https://github.com/NehaSama4833/hedgecheck', updated: '2026-12-18T10:00:00Z', topics: ['portfolio'] }] },
  medium: { ok: true, articles: [{ title: 'Post', url: 'https://medium.com/@neharakeshsharma2207/post', date: '2026-12-18T10:00:00Z' }] },
  talks: [{ title: 'Talk', where: 'an event', when: '2099-01', status: 'upcoming' }],
});

test('good data passes', () => { assert.doesNotThrow(() => checkLive(good())); });

test('zero repos blocks the deploy', () => {
  const d = good(); d.github.publicRepos = 0;
  assert.throws(() => checkLive(d), ContractError);
});

test('no repo dates blocks the deploy', () => {
  const d = good(); d.github.createdDates = [];
  assert.throws(() => checkLive(d), ContractError);
});

test('a future date blocks the deploy', () => {
  const d = good(); d.github.createdDates = ['2099-01-01'];
  assert.throws(() => checkLive(d), ContractError);
});

test('links outside the allow-list are rejected', () => {
  assert.throws(() => checkRepoUrl('javascript:alert(1)'), ContractError);
  assert.throws(() => checkRepoUrl('https://github.com/someone-else/repo'), ContractError);
  assert.throws(() => checkRepoUrl('https://evil.example/NehaSama4833/x'), ContractError);
  assert.throws(() => checkMediumUrl('https://medium.com/x" onmouseover="alert(1)'), ContractError);
  assert.equal(checkRepoUrl('https://github.com/NehaSama4833/plumbline'), 'https://github.com/NehaSama4833/plumbline');
});

test('broken talks.json is caught', () => {
  assert.throws(() => checkTalks([]), ContractError);
  assert.throws(() => checkTalks([{ title: 'x', where: 'y', when: 'next year', status: 'given' }]), ContractError);
  assert.throws(() => checkTalks([{ title: 'x', where: 'y', when: '2027', status: 'maybe' }]), ContractError);
  assert.equal(checkTalks([{ title: ' x ', where: 'y', when: '2099-01', status: 'given' }])[0]?.title, 'x');
});

test('text is cleaned and capped', () => {
  assert.equal(cleanText('a\u0000b\n\nc'), 'a b c');
  assert.equal(cleanText('x'.repeat(500)).length, 200);
  assert.equal(cleanText(42), '');
});

test('medium rss is parsed', () => {
  const a = parseMediumRss('<item><title><![CDATA[Hi]]></title><link>https://medium.com/@u/hi?source=rss</link><pubDate>Fri, 18 Dec 2026 10:00:00 GMT</pubDate></item>');
  assert.equal(a.length, 1);
  assert.equal(a[0]?.title, 'Hi');
  assert.equal(a[0]?.url, 'https://medium.com/@u/hi');
});
