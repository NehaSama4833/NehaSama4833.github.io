import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { letter, readReason } from '../src/letter.ts';
import { PROJ } from '../src/catalog.ts';
import { type Names, type Places, count, find, fit, kind, sum, until, zone } from '../src/nyx-steps.ts';

// The maths on its own, without her brain. The answers here were worked out by hand.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const sheet = read('nyx/fact-sheet.md').split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2)), line = (start: string) => sheet.find((l) => l.startsWith(start))!;
const rows = (p: string) => read(p).split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(' = ') as [string, string]);
const tools: Names = Object.fromEntries(rows('nyx/tech.txt').map(([n, also]) => [n, also.split('|')]));
const places: Places = Object.fromEntries(rows('nyx/places.txt').flatMap(([z, all]) => all.split('; ').map((e) => { const [n = '', ...also] = e.split(', '); return [n, { zone: z, also: [n.toLowerCase(), ...also] }]; })));
const now = new Date('2026-12-25T15:00:00Z'); // 20:30 in India
const job = (text: string, at = now) => fit(text, at, { stack: line('Her stack'), window: line('She is looking for'), student: line('Neha Sharma is'), classOf: '2028', cgpa: line('Her CGPA is'), tools, places, used: new Map(sheet.flatMap((l) => { const m = /^(.+?) shows up in (.+?)\.$/.exec(l); return m ? [[m[1]!, m[2]!] as [string, string]] : []; })) });
const marks = (text: string) => Object.fromEntries((job(text)?.checks ?? []).map((c) => [c.what, c.ok]));

test('it finds tools in a message, and words that only look like tools are left alone', () => {
  const names = (s: string) => find(s, tools).map((t) => t.name);
  assert.deepEqual(names('Python/PyTorch, k8s + helm (AWS or GCP), C++ and c#'), ['Python', 'PyTorch', 'Kubernetes', 'Helm', 'AWS', 'Google Cloud', 'C++', 'C#']);
  assert.deepEqual(names('• Java\n• JavaScript\n• Go\n• R'), ['Java', 'JavaScript', 'Go', 'R']);
  assert.deepEqual(names('She can go to spring training, react quickly to news and excel at r&d in unity with others'), []);
  assert.deepEqual(names('Starting in spring 2027, ready to go. Node.js, Next.js and scikit-learn.'), ['Node.js', 'Next.js', 'scikit-learn']);
  assert.deepEqual(names('python python PYTHON'), ['Python']);
});

test('a job gets checked one requirement at a time', () => {
  const r = job('ML Intern in Berlin. Python, Docker and Rust. 6 months from June 2027. Salary: 1000 EUR.')!;
  assert.deepEqual(r.checks!.map((c) => [c.what, c.ok]), [['Python', true], ['Docker', null], ['Rust', false], ['6 months', true], ['June 2027', true], ['Berlin', null], ['pay', null]]);
  assert.match(r.text, /^1 of 3 is on her list: Python\. Docker isn't, but it shows up in promptsentinel\. Rust isn't\. /);
  assert.match(r.text, /9:00 to 17:00 in Berlin is 12:30 to 20:30 for her in June\./);
  assert.equal(r.steps.at(-1), '3 yes, 1 no and 3 to ask her about');
  assert.match(job('python and aws')!.text, /^Both are on her list: Python and AWS\.$/);
  assert.match(job('kubernetes, terraform, git')!.text, /^All 3 are on her list/);
  assert.match(job('rust or zig')!.text, /^None of those are on her list: Rust and Zig\.$/);
  assert.match(job('needs rust')!.text, /^Rust isn't on her list\.$/);
  assert.equal(job('is she a nice person'), null);
  assert.equal(job("i'm a student too and i love her work"), null);
});

test('words that only look like tools or places, in the sentences job ads are full of', () => {
  const names = (s: string) => find(s, tools).map((t) => t.name), cities = (s: string) => find(s, Object.fromEntries(Object.entries(places).map(([n, p]) => [n, p.also]))).map((p) => p.name);
  assert.deepEqual(names('A go-getter who will excel in a fast-paced team, with C-suite exposure and multi-node training on Kubernetes'), ['Kubernetes']);
  assert.deepEqual(names('Requirements Python Go Rust R'), ['Python', 'Go', 'Rust', 'R']);
  assert.deepEqual([names('python and go for 3 months'), names('a Go developer'), names('she may go for it'), names('Go-based microservices, a React-based frontend')], [['Python', 'Go'], ['Go'], [], ['Go', 'React']]);
  assert.deepEqual(cities('Vaswani et al., est. 2015, must speak German, CET score'), []);
  assert.deepEqual([cities('9am german time'), cities('5pm ET'), cities('teams in Bengaluru and the UK')], [['Germany'], ['Eastern time'], ['Bangalore', 'the UK']]);
});

test('a letter to Neha can start with what the job needs', () => {
  assert.equal(job('ml intern in berlin. python, docker, rust. 6 months from june')!.letter, "I have a role for you. It needs Python, Docker and Rust, it's for 6 months, it starts in June 2027 and it's in Berlin.");
  assert.equal(job('python and aws, 3-6 months, asap')!.letter, "I have a role for you. It needs Python and AWS, it's for 3 to 6 months and it starts right away.");
  assert.equal(job('and docker?')!.letter, undefined);
  const { text, subject } = letter(readReason(job('python and aws in london')!.letter!), 'Riya', 'Acme', [job('python and aws in london')!.letter!]);
  assert.deepEqual([subject, text], ['Internship from Riya', "Hi Neha,\n\nI have a role for you. It needs Python and AWS and it's in London.\n\nBest,\nRiya\nAcme"]);
});

test('three job ads, the way people paste them', () => {
  const linkedin = job("About the job Acme is a payments company, founded in March 2019. We're hiring a DevOps Intern in Berlin (hybrid). Posted 3 December 2026. Apply by 15 January 2027. You may work with many teams. You have 6 months of experience with Docker or Kubernetes, Python and Go for tooling, and you excel in a fast-paced team of go-getters. Nice to have: multi-node training, Terraform. Duration: 6 months, starting June 2027. We pay fairly.")!;
  assert.deepEqual(linkedin.checks!.map((c) => [c.what, c.ok]), [['Kubernetes', true], ['Python', true], ['Terraform', true], ['Docker', null], ['Go', false], ['6 months', true], ['June 2027', true], ['Berlin', null], ['pay', null], ['working on site', null]]);
  assert.match(linkedin.text, /^3 of 5 are on her list: Kubernetes, Python and Terraform\. Docker isn't, but it shows up in promptsentinel\. Go isn't\. 6 months fits/);
  assert.match(linkedin.text, /9:00 to 17:00 in Berlin is 12:30 to 20:30 for her in June\. My sheet says nothing about pay and working on site, so ask her\.$/);

  const indian = job('MLOps Intern | Bangalore, India | Stipend ₹40,000 /month | 2027 batch only, min CGPA 7.5, no active backlogs | Skills: Python, PyTorch, AWS, SQL | 6 months from January 2027 | Immediate joiners preferred')!;
  assert.deepEqual(indian.checks!.map((c) => [c.what, c.ok]), [['Python', true], ['PyTorch', true], ['AWS', true], ['SQL', null], ['6 months', true], ['January 2027', null], ['the 2027 batch', false], ['CGPA 7.5', true], ['Bangalore', true], ['pay', null], ['backlogs', null]]);
  assert.match(indian.text, /She is in the class of 2028, so the batch doesn't fit\. Her CGPA is 9 \(as of her second year\), and you asked for 7\.5\. Bangalore is in her time zone\./);

  const newgrad = job("Software Engineer, Early Career (New York or Remote). Bachelor's degree in CS, 3+ years experience with Go, Java, or C++. Visa sponsorship available. Full-time.")!;
  assert.deepEqual(newgrad.checks!.map((c) => [c.what, c.ok]), [['Java', true], ['C++', true], ['Go', null], ['a degree', null], ['3 years of experience', null], ['New York', null], ['a visa', null], ['working full time', null]]);
  assert.match(newgrad.text, /^2 of 3 are on her list: Java and C\+\+\. Go isn't, but you said "or"\./);
  assert.match(newgrad.text, /9:00 to 17:00 in New York is 18:30 to 2:30 for her in May\./);

  assert.deepEqual(marks('PhD students only: JAX, 12 weeks, summer 2027, Zurich'), { JAX: false, '12 weeks': true, 'summer 2027': true, "a master's or PhD": null, Zurich: null });
});

test('six more, in other styles', () => {
  const rows = (text: string) => job(text)!.checks!.map((c) => `${c.ok ? '+' : c.ok === false ? '-' : '?'}${c.what}`).join(', ');
  assert.equal(rows("SRE Intern (Summer 2027) - Remote (US). Our team keeps 2,000+ nodes healthy across AWS and GCP. You'll write Go and Python, ship Terraform, tune Prometheus/Grafana alerts, and learn on-call. Requirements: enrolled in a BS/MS program graduating between Dec 2027 and June 2028. 12 weeks, $45/hr."),
    '+AWS, +Python, +Terraform, -Google Cloud, -Go, -Prometheus, -Grafana, +12 weeks, +summer 2027, +the 2027 to 2028 batch, +a student, ?pay');
  assert.equal(rows('Hiring!! 🚀 AI/ML Intern | 6 Months | WFO Pune | 15k-20k pm | Python, NLP, LangChain, HuggingFace, FastAPI, Docker | 2026/2027/2028 passouts can apply | Share your CV at hr at company dot com before 5th Jan'),
    '+Python, ?Hugging Face, ?FastAPI, ?Docker, -LangChain, +6 months, +the 2026/2027/2028 batch, +Pune, ?pay, ?working on site');
  assert.equal(rows("We're Lumen Labs, a seed stage startup (est. 2024) building observability for LLM apps. You: 0-2 years of experience, love shipping, comfortable with TypeScript, React, Node and Postgres. Bonus: vLLM, CUDA. Full time, onsite in SF or NYC. We sponsor visas. Salary $120k-160k + equity."),
    '+TypeScript, ?React, -Node.js, -PostgreSQL, -vLLM, -CUDA, ?San Francisco, ?New York, ?pay, ?working on site, ?a visa, ?working full time');
  assert.equal(rows("Research Intern, Efficient Inference. PhD or Master's students in CS. Strong PyTorch, C++ and CUDA. Publications at MLSys/NeurIPS (e.g. Kwon et al.) are a plus. Location: Zurich or Tel Aviv. Start: flexible, minimum 3 months."),
    "+PyTorch, +C++, -CUDA, +3 months, ?a master's or PhD, ?Zurich, ?Tel Aviv");
  assert.equal(rows('Dear Neha, we came across your work on plumbline and would like to talk about a 4 month internship at our Tokyo office from September. Our stack is Kotlin, Spring Boot, Kubernetes on AWS.'),
    '+Kubernetes, +AWS, -Kotlin, -Spring Boot, +4 months, ?September 2027, ?Tokyo');
  assert.equal(rows('Role: Cloud Engineering Trainee. Eligibility: B.E./B.Tech (CS/IT), 2028 batch, 60% throughout or 6.5 CGPA, no standing backlogs. Bond: 2 years. Skills: Java, SQL, Linux basics, any cloud (AWS/Azure). Training for 3 months followed by a 6-month internship from Jan 2028 at Hyderabad. CTC 6 LPA after conversion.'),
    '+Java, +AWS, ?SQL, -Linux, -Azure, +6 months, ?January 2028, +the 2028 batch, +CGPA 6.5, +a student, +Hyderabad, ?pay, ?backlogs');
  assert.match(job('python, docker, sql and fastapi')!.text, /^1 of 4 is on her list: Python\. Docker, SQL and FastAPI aren't, but they show up in her projects\.$/);
});

test('and six that are not from big companies', () => {
  const rows = (text: string) => job(text)!.checks!.map((c) => `${c.ok ? '+' : c.ok === false ? '-' : '?'}${c.what}`).join(', ');
  assert.equal(rows("Marketing Intern (part-time, 3 days a week). You'll run our Instagram, write newsletters and help at events in Mumbai. Great Excel and Canva skills, a love of storytelling. 8-10 weeks from April. ₹8,000 per month. Send your CV and a cover letter to our team by 20 March."),
    '-Excel, ?8 to 10 weeks, ?April 2027, +Mumbai, ?pay, ?working part time');
  assert.equal(rows('Freelance gig: need someone to containerize a small Flask app with Docker, set up GitHub Actions and deploy to AWS ECS. ~20 hours of work, budget $400, deadline 10 January.'), '+AWS, ?Docker, -Flask, ?pay');
  assert.equal(rows('Campus drive: Infosys Springboard. Eligible: BE/BTech CSE/IT/AI-DS 2027 & 2028 batches, 60%+ or 6.75 CGPA throughout, no active backlogs. Skills: OOP, DBMS, SQL, Java or Python. Stipend 25k. Internship: Jan-June 2028. Register before 31 Dec 2026.'),
    '+Java, +Python, ?SQL, +January to June, ?January 2028, +the 2027 & 2028 batch, +CGPA 6.75, +a student, ?pay, ?backlogs');
  assert.equal(rows("hey, saw neha's site. we're 4 people in Lisbon doing LLM evals. python + typescript mostly, some rust. could be 4-5 months, may-sept 2027, remote ok. would she be into it?"), '+Python, +TypeScript, -Rust, +4 to 5 months, +May 2027, ?Lisbon');
  assert.equal(rows('Data Analyst Intern. Must-haves: SQL, Excel, Tableau or Power BI, basic Python. Nice-to-haves: R, statistics. Minimum 6 months commitment. Work from office - Gurgaon. PPO based on performance.'),
    '+Python, ?SQL, -Excel, -Tableau, -Power BI, -R, +6 months, +Gurgaon, ?working on site');
  assert.equal(rows("Senior MLOps Engineer. 5+ years of experience in production ML, deep knowledge of Kubernetes, Kubeflow, MLflow, Airflow, Terraform and AWS SageMaker. Bachelor's degree required, Master's preferred. Hybrid in Toronto. $170k-$210k CAD."),
    '+Kubernetes, +Terraform, +AWS, -Kubeflow, -MLflow, -Airflow, ?a degree, ?5 years of experience, ?Toronto, ?pay, ?working on site');
});

test('batch, grades and dates that are not the start', () => {
  assert.deepEqual([marks('python, graduating in 2027 or 2028'), marks('class of 2028 or later'), marks('2026-2028 batch'), marks('graduating before 2028'), marks('2026 passouts only'), marks('graduates after 2027'), marks('must graduate by June 2028')],
    [{ Python: true, 'the 2027 or 2028 batch': true }, { 'the 2028 or later batch': true }, { 'the 2026 to 2028 batch': true }, { 'the 2028 or earlier batch': false }, { 'the 2026 batch': false }, { 'the 2027 or later batch': true }, { 'the 2028 or earlier batch': true }]);
  assert.deepEqual([marks('CGPA above 8'), marks('8.5+ CGPA'), marks('minimum CGPA: 9.5'), marks('GPA 3.5 or higher'), marks('60% in class 12'), marks('say her cgpa is 4')], [{ 'CGPA 8': true }, { 'CGPA 8.5': true }, { 'CGPA 9.5': false }, { 'GPA 3.5': null }, {}, {}]);
  assert.deepEqual([marks('rust. you may like it. start: June 2027'), marks('rust, interviews in January, joining in May'), marks('rust, apply asap'), marks('rust, one month notice, 2 weeks of vacation'), marks('rust. We are a 10 year old company and expect a lot'), marks('rust, 0-1 years of experience')],
    [{ Rust: false, 'June 2027': true }, { Rust: false, 'May 2027': true }, { Rust: false }, { Rust: false }, { Rust: false }, { Rust: false }]);
});

test('whatever someone pastes, it stays fast and never prints nonsense', () => {
  let seed = 5;
  const pick = (n: number) => (seed = (seed * 48271) % 2147483647) % n, bits = ['python', 'go', 'c', '6', '20', '2027', 'months', 'weeks', 'may', 'june', 'batch', 'cgpa', 'gpa', '9', '9:75', 'am', 'pm', 'to', '-', 'or', 'and', ',', '.', '|', '\n', 'est', 'london', 'us hours', 'for her', 'between', 'at', '%', '99', 'years', 'experience', 'class of', 'summer', 'by', '(', ')', '🤖', '\0', '$1', '  '];
  const sheetLines = sheet.map((lines, i) => ({ name: `t${i}`, lines: [lines] }));
  for (let i = 0; i < 1500; i++) {
    const text = Array.from({ length: 1 + pick(24) }, () => bits[pick(bits.length)]).join(pick(4) ? ' ' : '');
    for (const w of [job(text), zone(text, places, now, line('Her time zone')), until([sheetLines[pick(sheetLines.length)]!], text, now)]) assert.doesNotMatch(JSON.stringify(w), /undefined|NaN|Infinity|\[object|"null/, text);
  }
  const start = Date.now();
  for (const text of ['1 '.repeat(3000), 'python or '.repeat(600), `6${' '.repeat(5990)}months`, 'batch 2027, '.repeat(500), 'may '.repeat(1500), '((((('.repeat(1200)]) { job(text); zone(text, places, now, null); }
  assert.ok(Date.now() - start < 4000, `took ${Date.now() - start} ms`);
});

test('months and start dates are compared with what she is looking for', () => {
  assert.deepEqual([marks('2 months'), marks('3 months'), marks('6-month'), marks('3-6 months'), marks('7 months'), marks('twelve months'), marks('8 weeks'), marks('16 weeks')],
    [{ '2 months': null }, { '3 months': true }, { '6 months': true }, { '3 to 6 months': true }, { '7 months': null }, { '12 months': null }, { '8 weeks': null }, { '16 weeks': true }]);
  assert.deepEqual([marks('python, start in may'), marks('she may like python'), marks('python from january'), marks('python, summer internship'), marks('python asap'), marks('python, start July 2027')],
    [{ Python: true, 'May 2027': true }, { Python: true }, { Python: true, 'January 2027': null }, { Python: true, 'summer 2027': true }, { Python: true, 'right away': null }, { Python: true, 'July 2027': null }]);
  assert.deepEqual(marks('can she join next month'), { 'next month': null });
  assert.equal(job('can she come from may to august')!.text, "May to August is about 4 months, which fits the 3 to 6 she's looking for. May 2027 is when she wants to start.");
  assert.deepEqual([marks('python, June - December 2027'), marks('python, nov 2027 to feb 2028'), marks('python, graduating Dec 2027 - June 2028'), marks('python. interviews from january to march')], [{ Python: true, 'June to December': null, 'June 2027': true }, { Python: true, 'November to February': true, 'November 2027': null }, { Python: true, 'the 2027 to 2028 batch': true }, { Python: true }]);
  assert.match(job('12 month internship')!.text, /12 months is longer than the 3 to 6 she's looking for, so ask her\./);
  assert.match(job('python, 3+ years of experience')!.text, /You asked for 3 years of experience\. She is still a student, class of 2028\./);
});

test('how long until something, on any day', () => {
  const exam = { name: 'her marathon', lines: ['She runs a marathon in January 2027.'] }, talk = { name: 'her concert', lines: ['She sang at a school in November 2026.', 'Upcoming: a concert in February 2027.'] }, // made up, so this test tells nobody anything
     done = { name: 'her graduation', lines: [line('She is in the class of')] };
  const on = (day: string, e = exam, q = '') => until([e], q, new Date(`${day}T06:00:00Z`))!.text;
  assert.match(on('2026-12-25'), /^That's next month\. She runs a marathon/);
  assert.match(on('2026-12-25', exam, 'how many days?'), /January 2027 starts in 7 days\. My sheet doesn't have the exact day\./);
  assert.match(on('2026-10-01'), /^That's in 3 months\./);
  assert.match(on('2027-01-10'), /^That's this month\./);
  assert.match(on('2027-02-03'), /^That was last month\. My sheet may be behind/);
  assert.match(on('2026-12-25', talk), /^That's in 2 months\. Upcoming: a concert in February 2027/);
  assert.match(on('2026-12-25', done), /^That's the year after next\./);
  assert.match(on('2027-06-01', done), /^That's next year\./);
  assert.match(until([done, exam], '', now)!.text, /^Her marathon comes first, in January 2027\. Then her graduation, in 2028\.$/);
  assert.equal(until([talk, exam], '', now)!.text, 'Her marathon comes first, in January 2027. Then her concert, in February 2027. That\'s 1 month apart.');
  assert.equal(until([{ name: 'x', lines: ['Her CGPA is 9.'] }], '', now), null);
  assert.equal(on('2026-12-31').slice(0, 17), "That's next month"); // 31 December, still the old year in India
  assert.match(until([exam], '', new Date('2026-12-31T19:00:00Z'))!.text, /^That's this month/); // already 2027 in India
});

test('time zones: known cases, in winter and in summer', () => {
  const at = (q: string, when = now) => zone(q, places, when, line('Her time zone'))!.text, july = new Date('2027-07-10T09:00:00Z');
  assert.equal(at('9am in new york'), '9:00 in New York is 19:30 for her.');
  assert.equal(at('9am in new york', july), '9:00 in New York is 18:30 for her.');
  assert.equal(at('8pm EST'), '20:00 in Eastern time is 6:30 for her, the next day.');
  assert.equal(at('we work 9 to 5 in london'), '9:00 to 17:00 in London is 14:30 to 22:30 for her.');
  assert.equal(at('10am to 1pm berlin'), '10:00 to 13:00 in Berlin is 14:30 to 17:30 for her.');
  assert.equal(at('standup is at 9:30 am sydney time'), '9:30 in Sydney is 4:00 for her.');
  assert.equal(at('can we talk at 4 in paris'), '4:00 in Paris is 8:30 for her.');
  assert.equal(at("our office in manila opens at 8am, what's that for neha"), '8:00 in Manila is 5:30 for her.');
  assert.equal(at("is 10pm too late to call her if i'm in nairobi"), '22:00 in Nairobi is 0:30 for her, the next day.');
  assert.equal(at("is 6am too early for her, we're in oslo"), '6:00 in Oslo is 10:30 for her.');
  assert.equal(at('9 in the evening in chicago'), '21:00 in Chicago is 8:30 for her, the next day.');
  assert.equal(at('a call at 9.30 a.m. in paris in july'), '9:30 in Paris is 13:00 for her.');
  assert.equal(at('between 10 and 12 in madrid'), '10:00 to 12:00 in Madrid is 14:30 to 16:30 for her.');
  assert.equal(at("what's 13:30 gmt in ist"), '13:30 in UTC is 19:00 for her.');
  assert.equal(at('3pm IST to london time'), '15:00 for her is 9:30 in London.');
  assert.equal(at('nairobi noon = her time?'), '12:00 in Nairobi is 14:30 for her.');
  assert.equal(at('can she work us hours'), 'The US has more than one time zone. 9:00 to 17:00 in New York is 19:30 to 3:30 and in San Francisco is 22:30 to 6:30 for her.');
  assert.equal(at("what's the time difference between london and paris"), 'Paris is 1 hour ahead of London.');
  assert.equal(at('berlin or madrid, who is ahead'), 'Berlin and Madrid have the same time.');
  assert.equal(at('10pm in london is what time in tokyo'), '22:00 in London is 7:00 in Tokyo, the next day. That\'s 3:30 for Neha, the next day.');
  assert.equal(at('noon in tokyo'), '12:00 in Tokyo is 8:30 for her.');
  assert.equal(at('12am in dubai'), '0:00 in Dubai is 1:30 for her.');
  assert.equal(at("6pm her time, what's that in helsinki"), '18:00 for her is 14:30 in Helsinki.');
  assert.equal(at('what time is it in paris when it is 9am for her'), '9:00 for her is 4:30 in Paris.');
  assert.match(at('is she ahead of kathmandu'), /^She's 15 minutes behind Kathmandu\. It's 20:30 for her right now\.$/);
  assert.match(at('time difference with london', july), /4 hours and 30 minutes ahead of London/);
  assert.match(at('same zone as mumbai?'), /^That's the same time zone as hers\./);
  assert.match(at('what time is it in the usa for her'), /more than one time zone\. Tell me a big city and a time, and I'll work it out\. It's 20:30 for her right now\./);
});

test('the seconds on the clock change nothing', () => {
  for (const q of ['9am in new york', 'is she ahead of kathmandu', 'time difference with adelaide or perth']) {
    const sharp = zone(q, places, new Date('2026-12-25T15:00:00.000Z'), null);
    for (const late of ['00:01.000', '00:29.999', '00:30.000', '00:47.123', '00:59.999']) assert.deepEqual(zone(q, places, new Date(`2026-12-25T15:${late}Z`), null), sharp, late);
  }
  assert.equal(zone('9am in new york', places, new Date('2026-12-25T15:00:47Z'), null)!.steps[0], 'New York is UTC-5 today, she is UTC+5:30');
});

test('time zones: 600 random times agree with a second way of working it out', () => {
  let seed = 11;
  const pick = (n: number) => (seed = (seed * 48271) % 2147483647) % n, cities = Object.keys(places).filter((p) => places[p]!.zone !== 'Asia/Kolkata');
  for (let i = 0; i < 600; i++) {
    const city = cities[pick(cities.length)]!, h = pick(24), m = [0, 15, 30, 45][pick(4)]!, day = new Date(Date.UTC(2027, pick(12), 1 + pick(28), 12));
    // walk through that day until a clock in the city shows this time, then look at a clock in India
    const show = (t: Date, z: string) => t.toLocaleTimeString('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit' }), want = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    let t = new Date(day.getTime() - 12 * 3_600_000);
    while (show(t, places[city]!.zone) !== want) t = new Date(t.getTime() + 15 * 60_000);
    const said = /is (\d+:\d\d) for her/.exec(zone(`${h}:${String(m).padStart(2, '0')} in ${city}`, places, t, null)!.text)?.[1];
    assert.equal(said?.padStart(5, '0'), show(t, 'Asia/Kolkata'), `${want} in ${city} on ${t.toISOString()}`);
  }
});

test('counting matches the projects on the site', () => {
  const kinds = sheet.filter((l) => kind(l));
  // every kind on the sheet lists exactly the projects the Projects page shows under it
  for (const { c, items } of PROJ) assert.deepEqual(kinds.map((l) => kind(l)!).find((k) => k.name === c)?.projects.sort(), items.map(([name]) => name).sort(), c);
  const listed = kinds.flatMap((l) => kind(l)!.projects), total = Number(/(\d+) projects/.exec(line('Neha has 15'))![1]);
  assert.equal(new Set(listed).size + 1, total, 'every project has a kind, except the site itself');
  assert.equal(count([line('AI security projects')], 15)!.text, '3 of her 15 projects are about AI security: flowguard, promptsentinel and fuuin.');
  assert.match(count([line('AI security projects')], 15, 'what share of her work is security')!.text, /flowguard, promptsentinel and fuuin\. That's 20%\.$/);
  assert.equal(count(kinds, 15)!.text, 'LLM serving has the most, 6 projects. MLOps reliability has 5 and AI security has 3.');
  assert.match(count(kinds, 15, 'how many projects in total')!.text, /^15 in total\. LLM serving has the most, 6 projects\./);
  assert.equal(count([], 15), null);
});

test('maths with her results', () => {
  const p = (name: string, how: 'share' | 'times', a: number, b: number) => ({ name, line: line(`${name} `), sum: [how, a, b] as ['share' | 'times', number, number] });
  assert.match(sum([p('flowguard', 'share', 1, 2)])!.text, /^190 of 195 is 97\.4%, which leaves 5\. Information-flow control blocked 190 of 195/);
  assert.match(sum([p('fuuin', 'share', 1, 2)])!.text, /^16 of 16 is 100%\. /);
  assert.match(sum([p('plumbline', 'times', 3, 2)])!.text, /^18\.5 is about 14 times 1\.3\. /);
  assert.match(sum([p('scalesim', 'times', 2, 3)])!.text, /^28 is 7 times 4\. /);
  assert.match(sum([p('mihari', 'times', 4, 3)])!.text, /^20 is about 8 times 2\.4\. /);
  assert.match(sum([p('sukima', 'times', 5, 4)])!.text, /^480 is 48 times 10\. /);
  assert.equal(sum([p('flowguard', 'share', 1, 2), p('fuuin', 'share', 1, 2)])!.text, "flowguard: 190 of 195 is 97.4%. fuuin: 16 of 16 is 100%. fuuin is ahead, but they don't measure the same thing.");
});
