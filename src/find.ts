// The search behind Ctrl K: every page of the site, and the things you can do here.
import { HOOK, RUNS } from './catalog.ts';
import { PAGES } from './pages.ts';

export type Entry = { label: string; hint: string; words: string; path?: string; url?: string; act?: string };

const simple = (t: string): string => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const name = (title: string): string => title.replace(/ · Neha Sharma$/, '');

export const ENTRIES: Entry[] = [
  ...PAGES.map(({ path, view, item, title, description }): Entry => {
    const label = !view ? 'Home' : item ? (view === 'projects' ? name(title).split(': ')[0]! : item.replace(/-+$/, '')) : name(title);
    const hint = !view ? 'start page' : !item ? 'page' : view === 'projects' ? HOOK[item] ?? 'this website' : RUNS.find(([n]) => n === item)![2];
    return { label, hint, words: `${title} ${description} ${view ?? ''}`, path };
  }),
  { label: 'Download the résumé', hint: 'PDF, one page', words: 'cv resume pdf download', url: '/Neha-Sharma-Resume.pdf' },
  { label: 'Check a job ad', hint: 'Nyx goes through it line by line', words: 'hire hiring internship job fit role skills match', act: 'job' },
  { label: 'Book a call', hint: '15 or 30 minutes', words: 'meeting calendar schedule talk hire', url: 'https://app.cal.com/neha-mvyelq' },
  { label: 'GitHub', hint: 'where the code lives', words: 'repos code source', url: 'https://github.com/NehaSama4833' },
  { label: 'LinkedIn', hint: 'the professional me', words: 'connect hire', url: 'https://www.linkedin.com/in/neha-sharma-b08737316' },
  { label: 'Night mode', hint: 'on or off', words: 'dark light theme moon', act: 'night' },
];
const FIRST = ['Résumé', 'Check a job ad', 'plumbline', 'fuuin', 'flowguard', 'Book a call'];

// Every word has to be found somewhere. Names that start with it come first, then names that contain it, then everything else.
export function find(query: string, most = 7): Entry[] {
  const words = simple(query).split(/\s+/).filter(Boolean);
  if (!words.length) return FIRST.map((l) => ENTRIES.find((e) => e.label === l)!);
  const score = ({ label, hint, words: more }: Entry): number => {
    const l = simple(label), h = simple(hint), all = `${l} ${h} ${simple(more)}`;
    if (!words.every((w) => all.includes(w))) return 0;
    return l.startsWith(words[0]!) ? 4 : words.every((w) => l.includes(w)) ? 3 : words.every((w) => `${l} ${h}`.includes(w)) ? 2 : 1;
  };
  return ENTRIES.map((e) => [score(e), e] as const).filter(([s]) => s).sort((a, b) => b[0] - a[0]).slice(0, most).map(([, e]) => e);
}
