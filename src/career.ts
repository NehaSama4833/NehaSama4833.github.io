// The timeline and the skills on the Résumé page. Only things that really happened, with the month they happened in.
// Nothing that is still ahead belongs here, except the internship (tests/career.test.ts keeps it that way).
export type Step = { when: string; kind: 'lead' | 'talk' | 'build' | 'open source' | 'next'; what: string; more: string; to?: string; art: string }; // art: its drawing (src/cv.ts)

export const TIMELINE: Step[] = [ // newest first
  { when: '2027-05', kind: 'next', art: 'door', what: 'An internship. Maybe yours?', more: '3 to 6 months, from May or June', to: '/contact/' },
  { when: '2026-12', kind: 'open source', art: 'puzzle', what: 'Opened my first llm-d pull request', more: 'a docs fix: why your dashboard panels stay empty', to: 'https://github.com/llm-d/llm-d/pull/3285' },
  { when: '2026-11', kind: 'talk', art: 'mic', what: 'Taught MLOps to college students', more: 'From Notebook to Production, AWKUM, Pakistan', to: '/community/' },
  { when: '2026-11', kind: 'build', art: 'flask', what: '7 finished studies and a guard for AI agents', more: 'every one with tests and its honest limits', to: '/research/' },
  { when: '2026-10', kind: 'build', art: 'plumb', what: 'plumbline and the LLM serving simulators', more: 'benchmarks said 1.3 s, the truth was 18.5 s', to: '/projects/plumbline/' },
  { when: '2026-09', kind: 'build', art: 'tower', what: 'promptsentinel, a firewall for LLMs', more: '10 phases, runs with docker compose', to: '/projects/promptsentinel/' },
  { when: '2026-08', kind: 'build', art: 'pad', what: 'behavioral-autoscaler', more: 'game servers that start before the players arrive', to: '/projects/behavioral-autoscaler/' },
  { when: '2026-07', kind: 'build', art: 'pipe', what: 'First MLOps pipeline', more: 'train, deploy, benchmark, retrain', to: 'https://github.com/NehaSama4833/mlops-titanic-pipeline' },
  { when: '2026-02', kind: 'lead', art: 'match', what: 'Started an AWS Cloud Club at my college', more: 'zero members then, 1,600+ now. It is called AWS Student Builder Group today', to: '/community/' },
  { when: '2026-01', kind: 'build', art: 'cloud', what: 'First apps on AWS', more: 'a static site, then a to-do app', to: 'https://github.com/NehaSama4833/todo-app-on-aws' },
  { when: '2025-11', kind: 'build', art: 'phone', what: 'Sarthi, my first Android app, on GitHub', more: 'where all of this started', to: 'https://github.com/NehaSama4833/Sarthi' },
];
// before the timeline starts
export const SCHOOL = { art: 'cap', when: '2022 to 2025', what: 'Diploma in Computer Engineering', more: 'MSBTE, 91%' };
// what I also do, without a date
export const ALSO = 'Also: cloud lead at GDGoC, mentor in the ACM chapter, social sector lead at AMAR Media, volunteer at HerTechEra';

const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const month = (when: string): string => `${MONTH[+when.slice(5) - 1]} ${when.slice(0, 4)}`;
export const ahead = (when: string, now = new Date()): boolean => when > now.toISOString().slice(0, 7);

// Where each skill shows up. A skill without an entry is on the list, it just has no single place to point at.
const repo = (name: string): string => `https://github.com/NehaSama4833/${name}`;
export const SKILLS: [skill: string, places: [name: string, to: string][]][] = [
  ['Python', [['almost every project here', '/projects/'], ['and every study', '/research/']]],
  ['PyTorch', [['nyx', '/projects/nyx/'], ['behavioral-autoscaler', '/projects/behavioral-autoscaler/'], ['yuragi', '/research/yuragi/']]],
  ['Kubernetes', [['behavioral-autoscaler', '/projects/behavioral-autoscaler/'], ['scalesim', '/projects/scalesim/'], ['my llm-d docs fix', 'https://github.com/llm-d/llm-d/pull/3285']]],
  ['AWS', [['mlops-titanic-pipeline', repo('mlops-titanic-pipeline')], ['inbox-sentinel', repo('inbox-sentinel')], ['meeting-action-items', repo('meeting-action-items')]]],
  ['Terraform', [['iac-diff-engine', repo('iac-diff-engine')]]],
  ['TypeScript', [['this website', '/projects/pod-neha/']]],
  ['Java', [['Sarthi, my Android app', repo('Sarthi')]]],
  ['C / C++', []],
  ['JavaScript', []],
  ['Android', [['Sarthi, my first app', repo('Sarthi')]]],
  ['Git', []],
];
