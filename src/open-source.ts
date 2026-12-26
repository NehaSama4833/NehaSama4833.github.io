// Neha's open source work. Every night the pipeline asks GitHub whether it is still true (scripts/ingest.ts),
// and a line that isn't true any more disappears from the site and from what Nyx knows, all by itself.
export const PULL = { repo: 'llm-d/llm-d', number: 3285 }, ISSUE = { repo: 'llm-d/llm-d-router', number: 3895 };

export type OpenSource = { pull: 'open' | 'merged' | 'closed' | null; assigned: boolean | null }; // null: GitHub couldn't be asked tonight
export type Work = { name: string; what: string; to: string; row: string; pull: boolean };

export function openSource(now?: OpenSource | null): Work[] {
  const work: Work[] = [];
  if (now?.pull !== 'closed') work.push({ name: `llm-d #${PULL.number}`, what: `docs: why your dashboard panels are empty · ${now?.pull === 'merged' ? 'merged' : 'in review'}`, to: `https://github.com/${PULL.repo}/pull/${PULL.number}`, row: `llm-d #${PULL.number} dashboard docs`, pull: true });
  if (now?.assigned !== false) work.push({ name: `llm-d router #${ISSUE.number}`, what: "so plugins can't read a request that's gone · assigned to me, still being discussed", to: `https://github.com/${ISSUE.repo}/issues/${ISSUE.number}`, row: `llm-d router #${ISSUE.number} plugin types`, pull: false });
  return work;
}

// Nyx's fact sheet without the lines that stopped being true. The one about the pull request says "in review", so it goes as soon as that is over.
export function stillTrue(sheet: string, now?: OpenSource | null): string {
  const gone = [...(now?.pull === 'merged' || now?.pull === 'closed' ? [`#${PULL.number}`] : []), ...(now?.assigned === false ? [`#${ISSUE.number}`] : [])];
  return sheet.split('\n').filter((l) => !l.startsWith('- ') || !gone.some((n) => l.includes(n))).join('\n');
}

// What GitHub answers -> what the site needs to know
export function readOpenSource(pull: unknown, issue: unknown, user: string): OpenSource {
  const p = pull as { state?: string; merged?: boolean } | null, i = issue as { state?: string; assignees?: { login?: string }[] } | null;
  return {
    pull: p?.merged ? 'merged' : p?.state === 'open' || p?.state === 'closed' ? p.state : null,
    assigned: Array.isArray(i?.assignees) ? i.state === 'open' && i.assignees.some((a) => a.login === user) : null,
  };
}
