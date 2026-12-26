// Nightly ingest: GitHub + Medium + talks.json -> data contract -> src/data/live.json
// Run: node scripts/ingest.ts            (real data, used by GitHub Actions)
//      node scripts/ingest.ts --fixtures (sample data from tests/fixtures, for local testing)
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { GH_USER, MEDIUM_USER, RUNS_URL, cleanText, checkLive, checkTalks, parseMediumRss, readRuns, ContractError } from './contract.ts';
import type { Live, LogLine, Repo } from './contract.ts';
import { checkAll } from './claims.ts';
import { ISSUE, PULL, readOpenSource } from '../src/open-source.ts';

const FIXTURES = process.argv.includes('--fixtures');
const OUT = new URL('../src/data/live.json', import.meta.url);

async function get(url: string, kind: 'json' | 'text'): Promise<unknown> {
  if (FIXTURES) {
    const name = url.includes('/actions/') ? 'runs.json' : url.includes('/repos') ? 'repos.json' : url.includes('api.github.com') ? 'user.json' : 'medium.xml';
    const body = await readFile(new URL(`../tests/fixtures/${name}`, import.meta.url), 'utf8');
    return kind === 'json' ? JSON.parse(body) : body;
  }
  const headers: Record<string, string> = { 'User-Agent': 'pod-neha-ingest', Accept: kind === 'json' ? 'application/vnd.github+json' : 'application/rss+xml' };
  if (url.startsWith('https://api.github.com') && process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return kind === 'json' ? res.json() : res.text();
}

type GhRepo = { name: string; description: string | null; language: string | null; html_url: string; pushed_at: string; created_at: string; topics?: string[]; fork: boolean; archived: boolean };

// Everything it does goes in the log, and the Writing page shows that log as it is.
const log: LogLine[] = [];
const note = (text: string, level: LogLine['level'] = 'info') => { log.push({ at: new Date().toISOString(), level, text }); (level === 'warn' ? console.warn : console.log)(text); };
const many = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`;

async function main() {
  note({ schedule: 'nightly run started', push: 'run started, because the site changed' }[process.env.GITHUB_EVENT_NAME ?? ''] ?? 'run started by hand');
  // GitHub is a hard source: if it fails, the whole run fails.
  const user = (await get(`https://api.github.com/users/${GH_USER}`, 'json')) as { public_repos: number };
  const repos: GhRepo[] = [];
  for (let page = 1; page <= 3; page++) {
    const batch = (await get(`https://api.github.com/users/${GH_USER}/repos?type=owner&sort=created&per_page=100&page=${page}`, 'json')) as GhRepo[];
    repos.push(...batch);
    if (batch.length < 100 || FIXTURES) break;
  }
  const own = repos.filter((r) => !r.fork);
  note(`github: ${many(user.public_repos, 'public repo')}, ${own.length} of them not forks`);
  const latest = [...own].sort((a, b) => b.pushed_at.localeCompare(a.pushed_at))[0];
  const portfolio: Repo[] = own
    .filter((r) => !r.archived && (r.topics ?? []).includes('portfolio'))
    .sort((a, b) => b.pushed_at.localeCompare(a.pushed_at))
    .slice(0, 12)
    .map((r) => ({ name: cleanText(r.name, 80), description: cleanText(r.description ?? ''), language: cleanText(r.language ?? '', 30), url: r.html_url, updated: r.pushed_at, topics: (r.topics ?? []).map((t) => cleanText(t, 40)).slice(0, 8) }));

  // Medium is a soft source: if it fails, the site keeps working and just shows no articles.
  let medium: Live['medium'] = { ok: false, articles: [] };
  try {
    medium = { ok: true, articles: parseMediumRss((await get(`https://medium.com/feed/@${MEDIUM_USER}`, 'text')) as string) };
  } catch (e) {
    note(`medium: skipped tonight (${cleanText((e as Error).message, 60)})`, 'warn');
  }
  if (medium.ok) note(`medium: ${many(medium.articles.length, 'article')}`);

  // The site's own deploys, also a soft source.
  let pipeline: Live['pipeline'] = { ok: false, runs: [] };
  try {
    pipeline = { ok: true, runs: readRuns(await get(RUNS_URL, 'json')) };
    note(`github actions: ${many(pipeline.runs.length, 'finished run')}, ${pipeline.runs.filter((r) => r.result === 'passed').length} passed`);
  } catch (e) {
    note(`github actions: no run history tonight (${cleanText((e as Error).message, 60)})`, 'warn');
  }

  // Every result on the site is compared with the file in the repo it came from. A repo that can't be reached is skipped tonight,
  // but a number that isn't true any more stops everything (see checkLive).
  const { missing, ...claims } = FIXTURES ? { checked: {}, wrong: [], missing: [] } : await checkAll((url) => get(url, 'text') as Promise<string>);
  if (FIXTURES) note('claims: not checked, this is sample data', 'warn');
  else note(`claims: ${many(Object.values(claims.checked).reduce((a, b) => a + b, 0), 'number')} checked in ${many(Object.keys(claims.checked).length, 'repo')}, ${claims.wrong.length ? `${claims.wrong.length} wrong` : 'all true'}`, claims.wrong.length ? 'warn' : 'info');
  if (missing.length) note(`claims: couldn't open ${missing.join(', ')}`, 'warn');

  // The open source work on the Résumé page, a soft source too: only a clear "no" from GitHub hides a line.
  const ask = (path: string) => (FIXTURES ? Promise.resolve(null) : get(`https://api.github.com/repos/${path}`, 'json')).catch(() => null);
  const openSource = readOpenSource(await ask(`${PULL.repo}/pulls/${PULL.number}`), await ask(`${ISSUE.repo}/issues/${ISSUE.number}`), GH_USER);
  note(`open source: pull request #${PULL.number} is ${openSource.pull ?? 'unknown tonight'}, issue #${ISSUE.number} is ${{ true: 'still mine', false: 'not mine any more', null: 'unknown tonight' }[`${openSource.assigned}`]}`, openSource.pull === 'open' && openSource.assigned ? 'info' : 'warn');

  const talks = checkTalks(JSON.parse(await readFile(new URL('../content/talks.json', import.meta.url), 'utf8')));
  note(`talks.json: ${many(talks.filter((t) => t.status === 'given').length, 'talk')} given`);

  const live = checkLive({
    syncedAt: new Date().toISOString(),
    github: { publicRepos: user.public_repos, createdDates: own.map((r) => r.created_at.slice(0, 10)), portfolio, ...(latest && { lastPush: { repo: cleanText(latest.name, 80), at: latest.pushed_at } }) },
    medium,
    talks,
    pipeline,
    claims,
    openSource,
    log,
  });
  note('data contract: every check passed, on to the build');

  await mkdir(new URL('../src/data/', import.meta.url), { recursive: true });
  await writeFile(OUT, JSON.stringify(live, null, 2) + '\n');
  console.log(`ingest ok: ${live.github.publicRepos} public repos, ${portfolio.length} tagged portfolio, ${medium.articles.length} articles (medium ${medium.ok ? 'ok' : 'skipped'}), ${talks.length} talks`);
}

main().catch((e) => {
  console.error(e instanceof ContractError ? `data contract failed: ${e.message}` : `ingest failed: ${(e as Error).message}`);
  process.exit(1);
});
