// The Projects page: every project has its own little drawing on the line.
import { HOOK, PROJ, START } from './catalog.ts';
import { draw } from './line.ts';
import { NOTES } from './notes.ts';
import { routePath } from './route.ts';
import type { Plan } from './shelf.ts';
import { PROJECTS } from './things.ts';

const FINDING: Record<string, string> = Object.fromEntries(PROJ.flatMap(({ items }) => items.map(([n, , found]) => [n, found])));
export const PROJECT_PLAN: Plan = {
  groups: PROJ.map(({ c, items }, i) => ({ name: c, ids: [...items.map(([n]) => n), ...(i === PROJ.length - 1 ? ['pod-neha'] : [])] })),
  cols: (w) => (w > 1080 ? 6 : w > 700 ? 4 : 2), label: () => 74,
  end: ({ spots }) => spots.find((s) => s.id === 'pod-neha')!.x, // the line ends where you are
  art: (l) => draw(l, PROJECTS, ' transform="translate(6 5)"'), tell: (id) => FINDING[id] ?? null,
};
export const projectItem = (n: string): string => `<a class="item" data-r="${n}" href="${routePath({ view: 'projects', item: n })}"><b>${START.includes(n) ? '<i class="star" title="a good one to start with">★</i> ' : ''}${n === 'pod-neha' ? 'pod/neha' : n}</b><small>${HOOK[n] ?? 'this website. You are here'}</small>${NOTES[n]?.toy || NOTES[n]?.lab ? '<span class="tag">try it</span>' : ''}</a>`;
