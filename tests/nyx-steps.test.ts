import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { type Names, type Places, count, find, fit, kind, sum, until, zone } from '../src/nyx-steps.ts';

// The maths on its own, without her brain. The answers here were worked out by hand.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const sheet = read('nyx/fact-sheet.md').split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2)), line = (start: string) => sheet.find((l) => l.startsWith(start))!;
const rows = (p: string) => read(p).split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(' = ') as [string, string]);
const tools: Names = Object.fromEntries(rows('nyx/tech.txt').map(([n, also]) => [n, also.split('|')]));
const places: Places = Object.fromEntries(rows('nyx/places.txt').flatMap(([z, all]) => all.split('; ').map((e) => { const [n = '', ...also] = e.split(', '); return [n, { zone: z, also: [n.toLowerCase(), ...also] }]; })));
const now = new Date('2026-12-25T15:00:00Z'); // 20:30 in India
const job = (text: string, at = now) => fit(text, at, { stack: line('Her stack'), window: line('She is looking for'), student: line('Neha Sharma is'), classOf: '2028', tools, places, used: new Map(sheet.flatMap((l) => { const m = /^(.+?) shows up in (.+?)\.$/.exec(l); return m ? [[m[1]!, m[2]!] as [string, string]] : []; })) });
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
  assert.match(r.text, /9:00 to 17:00 in Berlin is 13:30 to 21:30 for her\./);
  assert.equal(r.steps.at(-1), '3 yes, 1 no and 3 to ask her about');
  assert.match(job('python and aws')!.text, /^Both are on her list: Python and AWS\.$/);
  assert.match(job('kubernetes, terraform, git')!.text, /^All 3 are on her list/);
  assert.match(job('rust or zig')!.text, /^None of those are on her list: Rust and Zig\.$/);
  assert.match(job('needs rust')!.text, /^Rust isn't on her list\.$/);
  assert.equal(job('is she a nice person'), null);
});

test('months and start dates are compared with what she is looking for', () => {
  assert.deepEqual([marks('2 months'), marks('3 months'), marks('6-month'), marks('3-6 months'), marks('7 months'), marks('twelve months'), marks('8 weeks'), marks('16 weeks')],
    [{ '2 months': null }, { '3 months': true }, { '6 months': true }, { '3 to 6 months': true }, { '7 months': null }, { '12 months': null }, { '8 weeks': null }, { '16 weeks': true }]);
  assert.deepEqual([marks('python, start in may'), marks('she may like python'), marks('python from january'), marks('python, summer internship'), marks('python asap'), marks('python, start July 2027')],
    [{ Python: true, 'May 2027': true }, { Python: true }, { Python: true, 'January 2027': null }, { Python: true, 'summer 2027': true }, { Python: true, 'right away': null }, { Python: true, 'July 2027': null }]);
  assert.deepEqual(marks('can she join next month'), { 'next month': null });
  assert.match(job('12 month internship')!.text, /12 months is longer than the 3 to 6 she's looking for, so ask her\./);
  assert.match(job('python, 3+ years of experience')!.text, /You asked for 3 years of experience\. She is still a student, class of 2028\./);
});

test('how long until something, on any day', () => {
  const exam = { name: 'her AWS exam', lines: [line('She is taking the AWS')] }, talk = { name: 'her DevConf talk', lines: [line('She gave'), line('Upcoming')] }, done = { name: 'her graduation', lines: [line('She is in the class of')] };
  const on = (day: string, e = exam, q = '') => until([e], q, new Date(`${day}T06:00:00Z`))!.text;
  assert.match(on('2026-12-25'), /^That's next month\. She is taking the AWS/);
  assert.match(on('2026-12-25', exam, 'how many days?'), /January 2027 starts in 7 days\. My sheet doesn't have the exact day\./);
  assert.match(on('2026-10-01'), /^That's in 3 months\./);
  assert.match(on('2027-01-10'), /^That's this month\./);
  assert.match(on('2027-02-03'), /^That was last month\. My sheet may be behind/);
  assert.match(on('2026-12-25', talk), /^That's in 2 months\. Upcoming: at DevConf in February 2027/);
  assert.match(on('2026-12-25', done), /^That's the year after next\./);
  assert.match(on('2027-06-01', done), /^That's next year\./);
  assert.match(until([done, exam], '', now)!.text, /^Her AWS exam comes first, in January 2027\. Then her graduation, in 2028\.$/);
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
  assert.equal(at('noon in tokyo'), '12:00 in Tokyo is 8:30 for her.');
  assert.equal(at('12am in dubai'), '0:00 in Dubai is 1:30 for her.');
  assert.equal(at("6pm her time, what's that in helsinki"), '18:00 for her is 14:30 in Helsinki.');
  assert.equal(at('what time is it in paris when it is 9am for her'), '9:00 for her is 4:30 in Paris.');
  assert.match(at('is she ahead of kathmandu'), /^She's 15 minutes behind Kathmandu\. It's 20:30 for her right now\.$/);
  assert.match(at('time difference with london', july), /4 hours and 30 minutes ahead of London/);
  assert.match(at('same zone as mumbai?'), /^That's the same time zone as hers\./);
  assert.match(at('what time is it in the usa for her'), /more than one time zone\. Tell me a city/);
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
  const kinds = sheet.filter((l) => kind(l)), app = read('src/app.js'), site = app.slice(app.indexOf('const PROJ='), app.indexOf('window.SECTIONS'));
  for (const l of kinds) for (const p of kind(l)!.projects) assert.ok(site.includes(`'${p}'`), `${p} is not on the Projects page`);
  const listed = kinds.flatMap((l) => kind(l)!.projects), total = Number(/(\d+) projects/.exec(line('Neha has 15'))![1]);
  assert.equal(new Set(listed).size + 1, total, 'every project has a kind, except the site itself');
  assert.equal(count([line('AI security projects')], 15)!.text, '3 of her 15 projects are about AI security: flowguard, promptsentinel and fuuin.');
  assert.equal(count(kinds, 15)!.text, 'LLM serving has the most, 6 projects. MLOps reliability has 5 and AI security has 3.');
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
