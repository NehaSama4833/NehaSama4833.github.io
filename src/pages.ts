// Every page of the site: its address, its name and one honest sentence about it.
// The browser uses this for the tab title. scripts/pages.ts turns it into real pages that Google can read and that look right when shared.
import { BRIEFS, PROJ, RUNS } from './catalog.ts';
import { NOTES } from './notes.ts';
import { type Route, routePath } from './route.ts';

export type Page = Route & { path: string; title: string; description: string };

const plain = (html: string): string => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const SECTIONS: Record<string, [title: string, description: string]> = {
  projects: ['Projects', `${PROJ.flatMap(({ items }) => items).length + 1} projects on LLM serving, AI security and MLOps. Each one has a hand-drawn notebook with a diagram, the results and what it can't tell you.`],
  research: ['Research', 'Small, reproducible studies about ML systems. Does batch size change a prediction? Can you trust a seed? Every number comes from a public repo.'],
  resume: ['Résumé', 'Computer Science and Engineering student at NMIET, Pune, class of 2028. Looking for a 3 to 6 month internship from May or June 2027. Download the one-page PDF.'],
  contact: ['Contact', 'Internships, research, talks or just a good argument about p99. Nyx, my robot, helps you write the message.'],
  writing: ['Writing', 'What I have written, what I am working on, and a live look at the pipeline that publishes this site every night.'],
  community: ['Community', 'I lead the AWS Student Builder Group at my college, mentor juniors and speak about MLOps.'],
  socials: ['Socials', 'GitHub, LinkedIn, X, Sessionize, Builder Center, dev.to, Medium and email. Everywhere you can find me.'],
  security: ['Security', 'The threat model of this website: what I protect, what could go wrong and what is still open.'],
};
const HOME: Page = { view: null, item: null, path: '/', title: 'Neha Sharma · ML infrastructure, LLM serving and AI security', description: 'Neha Sharma is a Computer Science and Engineering student in Pune who builds and breaks ML systems. Looking for an internship from May 2027. A portfolio built like an MLOps system, with a robot called Nyx.' };

export const ITEMS: Record<string, readonly string[]> = { ...Object.fromEntries(Object.keys(SECTIONS).map((view) => [view, []])), projects: [...PROJ.flatMap(({ items }) => items.map(([name]) => name)), 'pod-neha'], research: RUNS.map(([name]) => name) };

function project(name: string): Pick<Page, 'title' | 'description'> {
  const note = NOTES[name], [, what, finding] = PROJ.flatMap(({ items }) => items).find(([n]) => n === name) ?? [];
  return { title: `${note?.title ?? name}: ${plain(note?.q ?? what ?? '')}`, description: what && finding ? `${what} ${finding}` : plain(note?.why ?? '') };
}
// the finding that says the most, if it isn't the first one
const BEST: Record<string, number> = { 'yuragi-': 1, 'kakunin-': 1, saigen: 2, mekiki: 1 };
const short = (text: string): string => text.split(/(?<=[.?!]) /).reduce((all, s) => (all && all.length + s.length > 200 ? all : `${all} ${s}`.trim()), '');
function study(name: string): Pick<Page, 'title' | 'description'> {
  const brief = BRIEFS[name]!;
  return { title: `${name.replace(/-+$/, '')}: ${brief.q}`, description: short(plain(brief.f?.[BEST[name] ?? 0] ?? brief.why ?? '')) };
}

export const PAGES: Page[] = [HOME, ...Object.entries(SECTIONS).flatMap(([view, [title, description]]): Page[] => [
  { view, item: null, path: routePath({ view, item: null }), title: `${title} · Neha Sharma`, description },
  ...ITEMS[view]!.map((item) => { const { title: name, description: text } = view === 'research' ? study(item) : project(item); return { view, item, path: routePath({ view, item }), title: `${name} · Neha Sharma`, description: text }; }),
])];
export const pageOf = ({ view, item }: Route): Page => PAGES.find((p) => p.view === view && p.item === item) ?? HOME;
