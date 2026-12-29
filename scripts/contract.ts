// The data contract: everything the nightly pipeline pulls in must pass these checks
// before it can reach the site. If anything fails, the build stops and the old site stays up.

import type { OpenSource } from '../src/open-source.ts';

export const GH_USER = 'NehaSama4833';
export const MEDIUM_USER = 'Nehaa_4833';
export const RUNS_URL = `https://api.github.com/repos/${GH_USER}/${GH_USER}.github.io/actions/workflows/deploy.yml/runs?status=completed&per_page=40`;

export type Repo = { name: string; description: string; language: string; url: string; updated: string; topics: string[] };
export type Article = { title: string; url: string; date: string };
export type Talk = { title: string; where: string; when: string; status: 'given' | 'regular'; about: string }; // nothing that is still ahead: Neha tells people once it has happened
export type Run = { at: string; trigger: 'nightly' | 'push' | 'manual'; result: 'passed' | 'failed' | 'cancelled'; seconds: number };
export type LogLine = { at: string; level: 'info' | 'warn'; text: string };
export type Live = {
  syncedAt: string;
  github: { publicRepos: number; createdDates: string[]; portfolio: Repo[]; lastPush?: { repo: string; at: string } };
  medium: { ok: boolean; articles: Article[] };
  talks: Talk[];
  pipeline: { ok: boolean; runs: Run[] }; // this site's own deploys, oldest first
  claims: { checked: Record<string, number>; wrong: string[] }; // how many numbers per project still match its repo
  openSource: OpenSource;                // is what the site says about it still true?
  log: LogLine[];                         // what this ingest did, as it happened
};

export class ContractError extends Error {}
const fail = (msg: string): never => { throw new ContractError(msg); };

// Strip control characters and cap the length. Escaping happens again in the page itself.
export const cleanText = (v: unknown, max = 200): string =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';

const REPO_URL = new RegExp(`^https://github\\.com/${GH_USER}/[A-Za-z0-9._-]+$`);
const MEDIUM_URL = /^https:\/\/([a-z0-9-]+\.)?medium\.com\/[^\s"'<>]+$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const WHEN = /^(\d{4}(-\d{2})?)?$/; // empty = date not shown

const notFuture = (iso: string, what: string): string => {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) fail(`${what}: not a date (${iso})`);
  if (t > Date.now() + 86_400_000) fail(`${what}: date is in the future (${iso})`);
  return iso;
};

export function checkRepoUrl(url: string): string {
  if (!REPO_URL.test(url)) fail(`repo link not allowed: ${url}`);
  return url;
}

export function checkMediumUrl(url: string): string {
  if (!MEDIUM_URL.test(url)) fail(`article link not allowed: ${url}`);
  return url;
}

export function checkTalks(raw: unknown): Talk[] {
  if (!Array.isArray(raw) || raw.length === 0) fail('talks.json must be a non-empty list');
  return (raw as unknown[]).map((t, i) => {
    const o = t as Record<string, unknown>;
    const title = cleanText(o.title), where = cleanText(o.where), when = cleanText(o.when, 7), about = cleanText(o.about, 300), status = o.status;
    if (!title) fail(`talk ${i + 1}: title is missing`);
    if (!where) fail(`talk ${i + 1}: where is missing`);
    if (!WHEN.test(when)) fail(`talk ${i + 1}: when must look like 2027, 2027-02, or be empty (got "${when}")`);
    if (status !== 'given' && status !== 'regular') fail(`talk ${i + 1}: status must be "given" or "regular"`);
    if (when) notFuture(when, `talk ${i + 1}`);
    return { title, where, when, status: status as Talk['status'], about };
  });
}

// GitHub's list of workflow runs -> the last 30 finished ones. Anything half-finished or unknown is left out.
export function readRuns(raw: unknown): Run[] {
  const list = (raw as { workflow_runs?: unknown } | null)?.workflow_runs;
  if (!Array.isArray(list)) fail('pipeline runs: no list came back');
  const TRIGGER: Record<string, Run['trigger']> = { schedule: 'nightly', push: 'push', workflow_dispatch: 'manual' };
  const RESULT: Record<string, Run['result']> = { success: 'passed', failure: 'failed', timed_out: 'failed', startup_failure: 'failed', cancelled: 'cancelled' };
  const runs = (list as Record<string, unknown>[]).flatMap((r) => {
    const trigger = TRIGGER[String(r.event)], result = RESULT[String(r.conclusion)], began = Date.parse(String(r.run_started_at)), ended = Date.parse(String(r.updated_at));
    const seconds = Math.round((ended - began) / 1000);
    return trigger && result && seconds > 0 && seconds < 3600 ? [{ at: new Date(began).toISOString(), trigger, result, seconds }] : [];
  });
  return runs.sort((a, b) => a.at.localeCompare(b.at)).slice(-30);
}

export function checkLive(live: Live): Live {
  const g = live.github;
  if (!Number.isInteger(g.publicRepos) || g.publicRepos < 1 || g.publicRepos > 10_000) fail(`public repo count looks wrong: ${g.publicRepos}`);
  if (g.createdDates.length === 0) fail('no repo creation dates came back');
  if (g.createdDates.length > g.publicRepos) fail('more repo dates than public repos');
  g.createdDates.forEach((d) => { if (!DAY.test(d)) fail(`bad repo date: ${d}`); notFuture(d, 'repo date'); });
  g.portfolio.forEach((r) => { if (!r.name) fail('portfolio repo without a name'); checkRepoUrl(r.url); notFuture(r.updated, `repo ${r.name}`); });
  if (g.lastPush) { if (!/^[\w.-]+$/.test(g.lastPush.repo)) fail(`last push: odd repo name ${g.lastPush.repo}`); notFuture(g.lastPush.at, 'last push'); }
  live.medium.articles.forEach((a) => { if (!a.title) fail('article without a title'); checkMediumUrl(a.url); notFuture(a.date, `article ${a.title}`); });
  checkTalks(live.talks);
  live.pipeline.runs.forEach((r) => { notFuture(r.at, 'pipeline run'); if (!Number.isInteger(r.seconds) || r.seconds < 1) fail(`pipeline run ${r.at}: bad duration`); });
  if (live.claims.wrong.length) fail(`${live.claims.wrong.length} ${live.claims.wrong.length === 1 ? 'number' : 'numbers'} on this site no longer true:\n  ${live.claims.wrong.join('\n  ')}`);
  Object.entries(live.claims.checked).forEach(([name, n]) => { if (!/^[\w-]+$/.test(name) || !Number.isInteger(n) || n < 1) fail(`claims: bad entry for ${name}`); });
  if (![null, 'open', 'merged', 'closed'].includes(live.openSource.pull) || ![null, true, false].includes(live.openSource.assigned)) fail('open source: odd answer from GitHub');
  live.log.forEach((l) => { if (!cleanText(l.text)) fail('empty line in the ingest log'); notFuture(l.at, 'log line'); });
  notFuture(live.syncedAt, 'syncedAt');
  return live;
}

// Tiny RSS reader for Medium's feed: only pulls title, link and date from each <item>.
export function parseMediumRss(xml: string): Article[] {
  const out: Article[] = [];
  const unwrap = (s: string) => s.replace(/^<!\[CDATA\[/, '').replace(/\]\]>$/, '').trim();
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const item = m[1] ?? '';
    const pick = (tag: string) => unwrap((item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`)) ?? [])[1] ?? '');
    const title = cleanText(pick('title'));
    const url = pick('link').split('?')[0] ?? '';
    const date = new Date(pick('pubDate')).toISOString();
    if (title && url) out.push({ title, url, date });
  }
  return out.slice(0, 10);
}
