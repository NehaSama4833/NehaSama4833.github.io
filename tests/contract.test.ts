import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkLive, checkTalks, checkRepoUrl, checkMediumUrl, cleanText, parseMediumRss, readRuns, ContractError } from '../scripts/contract.ts';
import type { Live } from '../scripts/contract.ts';

const good = (): Live => ({
  syncedAt: '2026-12-19T00:00:00Z',
  github: { publicRepos: 56, createdDates: ['2026-10-31', '2026-11-06'], portfolio: [{ name: 'hedgecheck', description: 'x', language: 'Python', url: 'https://github.com/NehaSama4833/hedgecheck', updated: '2026-12-18T10:00:00Z', topics: ['portfolio'] }] },
  medium: { ok: true, articles: [{ title: 'Post', url: 'https://medium.com/@Nehaa_4833/post', date: '2026-12-18T10:00:00Z' }] },
  talks: [{ title: 'Talk', where: 'Somewhere', when: '2026-11', status: 'given', about: 'x' }],
  pipeline: { ok: true, runs: [{ at: '2026-12-19T00:00:00Z', trigger: 'nightly', result: 'passed', seconds: 33 }] },
  claims: { checked: { plumbline: 4, 'yuragi-': 3 }, wrong: [] },
  openSource: { pull: 'open', assigned: true },
  log: [{ at: '2026-12-19T00:00:00Z', level: 'info', text: 'nightly run started' }],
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
  assert.throws(() => checkMediumUrl('https://medium.com.evil.example/x'), ContractError);
  assert.equal(checkMediumUrl('https://neha.medium.com/post'), 'https://neha.medium.com/post'); // some accounts get their own address
  assert.equal(checkRepoUrl('https://github.com/NehaSama4833/plumbline'), 'https://github.com/NehaSama4833/plumbline');
});

test('broken talks.json is caught', () => {
  assert.throws(() => checkTalks([]), ContractError);
  assert.throws(() => checkTalks([{ title: 'x', where: 'y', when: 'next year', status: 'given' }]), ContractError);
  assert.throws(() => checkTalks([{ title: 'x', where: 'y', when: '2027', status: 'maybe' }]), ContractError);
  assert.equal(checkTalks([{ title: ' x ', where: 'y', when: '2026-02', status: 'given' }])[0]?.title, 'x');
  assert.throws(() => checkTalks([{ title: 'Talk', where: 'Somewhere', when: '2099-02', status: 'given' }]), /future/); // a talk goes up once it has been given
  assert.throws(() => checkTalks([{ title: 'Talk', where: 'Somewhere', when: '', status: 'upcoming' }]), /status/);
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

test('pipeline runs are read, oldest first, and odd ones are left out', () => {
  const run = (event: string, conclusion: string | null, from: string, to: string) => ({ event, conclusion, run_started_at: from, updated_at: to });
  assert.deepEqual(readRuns({ workflow_runs: [
    run('push', 'success', '2026-12-25T07:45:59Z', '2026-12-25T07:46:57Z'),
    run('schedule', 'success', '2026-12-25T01:24:24Z', '2026-12-25T01:25:16Z'),
    run('push', 'cancelled', '2026-12-25T07:50:00Z', '2026-12-25T07:50:12Z'),
    run('push', null, '2026-12-25T08:00:00Z', '2026-12-25T08:00:10Z'),
    run('pull_request', 'success', '2026-12-25T08:00:00Z', '2026-12-25T08:00:10Z'),
    run('push', 'success', 'not a date', '2026-12-25T08:00:10Z'),
  ] }), [
    { at: '2026-12-25T01:24:24.000Z', trigger: 'nightly', result: 'passed', seconds: 52 },
    { at: '2026-12-25T07:45:59.000Z', trigger: 'push', result: 'passed', seconds: 58 },
    { at: '2026-12-25T07:50:00.000Z', trigger: 'push', result: 'cancelled', seconds: 12 },
  ]);
  assert.throws(() => readRuns({ message: 'Not Found' }), ContractError);
  assert.throws(() => readRuns(null), ContractError);
  assert.equal(readRuns({ workflow_runs: Array.from({ length: 60 }, (_, i) => run('push', 'success', `2026-12-${10 + (i % 10)}T00:00:00Z`, `2026-12-${10 + (i % 10)}T00:00:40Z`)) }).length, 30);
});

test('a run from the future blocks the deploy', () => {
  const d = good(); d.pipeline.runs[0]!.at = '2099-01-01T00:00:00Z';
  assert.throws(() => checkLive(d), ContractError);
});

test('a number on the site that is not true any more stops the deploy', () => {
  assert.throws(() => checkLive({ ...good(), claims: { checked: {}, wrong: ['mihari: the site says "21.5%", results/report.md says 23.1'] } }), /1 number on this site no longer true:\n {2}mihari: the site says "21\.5%"/);
  assert.throws(() => checkLive({ ...good(), claims: { checked: { '<img>': 1 }, wrong: [] } }), /claims: bad entry/);
});

test('the last push has to look like one', () => {
  const at = new Date().toISOString();
  assert.ok(checkLive({ ...good(), github: { ...good().github, lastPush: { repo: 'plumbline', at } } }));
  assert.throws(() => checkLive({ ...good(), github: { ...good().github, lastPush: { repo: '<b>x</b>', at } } }), /odd repo name/);
  assert.throws(() => checkLive({ ...good(), github: { ...good().github, lastPush: { repo: 'x', at: '2099-01-01T00:00:00Z' } } }), /future/);
});
