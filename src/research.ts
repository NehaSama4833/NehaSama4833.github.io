// The Research page: the line draws the results. Every finished study is a small bar chart in one stroke,
// with the same numbers as in its brief. A study that is still running gets a dotted line and no colour, because there are no numbers yet.
import { BRIEFS, RUNS } from './catalog.ts';
import { thing, type Point } from './line.ts';
import { routePath } from './route.ts';
import type { Plan, Shelf } from './shelf.ts';
import { RUNNING, THINGS } from './things.ts';

const COLOURS = ['butter', 'pink', 'sage'], FINISHED = RUNS.filter(([, s]) => s === 'ok').map(([n]) => n), OPEN = RUNS.filter(([, s]) => s === 'run').map(([n]) => n);
export type Bar = { left: number; right: number; top: number; value: number; words: string; name: string; main: boolean };
/** The bars of a study around x. The tallest one is always the same height, and all of them start at zero. */
export function bars(id: string, x: number, y: number, size: number): Bar[] {
  const { bars: all = [], u = '' } = BRIEFS[id]!, max = Math.max(...all.map(([, v]) => v)), each = Math.min(34, 196 / all.length) * size, gap = each * .28;
  return all.map(([name, value, main], i) => { const left = x + (i - all.length / 2) * each + gap / 2; return { left, right: left + each - gap, top: y - (value / max) * 90 * size, value, words: value ? `${value}${u}` : '0', name, main: !!main }; });
}
const outline = (id: string, x: number, y: number, size: number): Point[] => bars(id, x, y, size).flatMap((b): Point[] => (b.value ? [[b.left, y], [b.left, b.top], [b.right, b.top], [b.right, y]] : [[b.left, y], [b.right, y]]));

function charts(l: Shelf): string {
  return l.spots.filter(({ id }) => FINISHED.includes(id)).map(({ id, x, y }, i) => {
    const all = bars(id, x, y, l.size), max = Math.max(...all.map((b) => b.value)), said = all.filter((b) => b.main || b.value === max || !b.value);
    return `<g class="thing chart" data-for="${id}" style="--i:${i}"><g>${all.map((b) => (b.value ? `<path class="${!b.main ? 'paper' : b.value < max / 4 ? 'coral' : COLOURS[i % COLOURS.length]}" d="M${b.left.toFixed(1)} ${y}V${b.top.toFixed(1)}H${b.right.toFixed(1)}V${y}Z" transform="translate(4 4)"/>` : '')).join('')}</g>${said.map((b) => `<text class="${b.value ? 'num' : 'num zero'}" x="${((b.left + b.right) / 2).toFixed(1)}" y="${(b.top - 7).toFixed(1)}">${b.words}</text>`).join('')}</g>`;
  }).join('');
}
export const RESEARCH_PLAN: Plan = {
  groups: [{ name: 'Finished', ids: FINISHED }, { name: 'Still running', ids: OPEN, open: true }],
  cols: (w) => (w > 1080 ? 4 : 2), label: (w) => (w > 700 ? 86 : 128), beside: 146,
  shape: (id, x, y, size) => (FINISHED.includes(id) ? outline(id, x, y, size) : []),
  end: ({ spots, w, size, cols }) => (cols === 2 ? Math.min(w * .95, spots.at(-1)!.x + 82 * size) : w * .77),
  art: (l) => { const last = l.spots.at(-1)!, tip = Number(/([\d.]+) [\d.]+$/.exec(l.open)![1]); return `${charts(l)}<path class="ink" data-line pathLength="1" d="${l.path}"/><path class="ink open" d="${l.open}"/><path data-way fill="none" d="${l.road}"/>${l.spots.filter(({ id }) => OPEN.includes(id)).map((s, i) => thing(s, 8 + i, l.size, RUNNING)).join('')}${thing({ id: 'writing', x: tip + 20 * l.size, y: last.y + 6 * l.size }, 11, l.size * .8, THINGS)}`; }, // the pencil is still busy
  tell: (id) => { const b = BRIEFS[id]!, main = b.bars?.find(([, , m]) => m); return main ? `${b.ct}. The coloured bar is ${main[0]}: ${main[1]}${b.u}.` : 'Still running. No numbers until I trust them.'; },
};
export const studyItem = (n: string): string => { const [, , question, found] = RUNS.find(([x]) => x === n)!; return `<a class="item study" data-r="${n}" href="${routePath({ view: 'research', item: n })}"><b>${question}</b><small>${n.replace(/-$/, '')}: ${found}</small></a>`; };
