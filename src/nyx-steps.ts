// The sums behind Nyx's answers. Her brain picks which kind of sum a question needs and what it is about.
// The code in this file works it out from lines on the fact sheet and writes down every step, so anyone can check her.
// Nothing here knows a fact about Neha: take a line off the sheet and that part of the answer is gone, too.

export type Check = { what: string; ok: boolean | null; why: string }; // one thing a job asks for. null: something to ask Neha
export type Worked = { text: string; steps: string[]; read: string[]; checks?: Check[] }; // read: the fact-sheet lines it used
export type Names = Record<string, string[]>;                          // Kubernetes -> kubernetes, k8s, ...
export type Places = Record<string, { zone: string; also: string[] }>; // London -> Europe/London, and other ways to type it

const HOME = 'Asia/Kolkata';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

const and = (items: string[]): string => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
const many = (n: number, what: string): string => `${n} ${what}${n === 1 ? '' : 's'}`;
const start = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const sentence = (line: string, ...words: string[]): string | undefined => line.split(/(?<=[.?!]) (?=[A-Z"])/).find((s) => words.every((w) => s.includes(w)));

// ---------- finding names in a message ----------
// "go", "r" and "spring" are tools, but also ordinary words. They only count in a place where a tool would stand.
const ALSO_WORDS = /^(go|c|r|ray|swift|unity|spring|excel|dart|julia|assembly|spark|helm|node|torch|containers|rails|react)$/;
const BEFORE_TOOL = /(^|[,/+&:;|()\n•·*-]|\b(and|or|know|knows|knowing|in|with|using|uses|use|need|needs|like|write|writes|learn|code|plus|vs|language|languages|skills|stack|is|our|strong|good|solid))$/;
const NOT_A_TOOL = /^(to|ahead|for|with|through|live|on|over|back|home|there|from|the|a|an|into|beyond|away|further|at|quickly|fast|well|semester|term|break|season|20\d\d)\b/;

export function find(message: string, names: Names): { name: string; at: number; end: number }[] {
  let text = message.toLowerCase().replace(/[\u2018\u2019]/g, "'");
  const hits: { name: string; at: number; end: number }[] = [];
  for (const [alias, name] of Object.entries(names).flatMap(([n, all]) => all.map((a): [string, string] => [a, n])).sort((a, b) => b[0].length - a[0].length)) {
    const safe = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    text = text.replace(new RegExp(`(?<![a-z0-9+#.])${safe}(?![a-z0-9+#]|\\.[a-z])`, 'g'), (word: string, at: number) => {
      const end = at + word.length;
      if (ALSO_WORDS.test(alias) && (!BEFORE_TOOL.test(text.slice(0, at).trimEnd()) || NOT_A_TOOL.test(text.slice(end).trimStart()))) return word;
      hits.push({ name, at, end });
      return '\0'.repeat(word.length); // so "java" isn't found again inside "java script"
    });
  }
  const seen = new Set<string>();
  return hits.sort((a, b) => a.at - b.at).filter((h) => !seen.has(h.name) && seen.add(h.name));
}

// ---------- dates ----------
type When = { year: number; month: number | null; text: string; line: string };
const WHEN = new RegExp(`(?:\\b(${MONTHS.join('|')})(?: or (?:${MONTHS.join('|')}))? )?\\b(20\\d\\d)\\b`, 'g');
const dates = (line: string): When[] => [...line.matchAll(WHEN)].map((m) => ({ year: Number(m[2]), month: m[1] ? MONTHS.indexOf(m[1]) : null, text: m[0].trim(), line }));

function today(now: Date): { year: number; month: number; day: number } {
  const [day = 1, month = 1, year = 2026] = new Intl.DateTimeFormat('en-GB', { timeZone: HOME }).format(now).split('/').map(Number);
  return { year, month: month - 1, day };
}

// The next date in these lines. One with a month beats a year alone. If all of them are over, the last one.
function next(lines: string[], now: Date): When | null {
  const t = today(now), all = lines.flatMap(dates);
  return all.find((w) => w.month !== null && w.year * 12 + w.month >= t.year * 12 + t.month) ?? all.find((w) => w.month === null && w.year > t.year) ?? all.find((w) => w.month === null && w.year === t.year) ?? all.at(-1) ?? null;
}

export function until(events: { name: string; lines: string[] }[], question: string, now: Date): Worked | null {
  const t = today(now), found = events.flatMap(({ name, lines }) => { const when = next(lines, now); return when ? [{ name, when }] : []; });
  const [first, second] = found;
  if (!first) return null;
  const todays = `today is ${t.day} ${MONTHS[t.month]} ${t.year}`;

  if (second) { // which one comes first?
    const place = (w: When) => w.year * 12 + (w.month ?? 0), same = first.when.year === second.when.year && (first.when.month === null || second.when.month === null || first.when.month === second.when.month);
    const [a, b] = place(first.when) <= place(second.when) ? [first, second] : [second, first];
    const steps = [`${first.name}: ${first.when.text}`, `${second.name}: ${second.when.text}`, 'put the two in order'];
    if (same) return { text: `Both are in ${first.when.month === null ? first.when.year : second.when.text}, and my sheet isn't more exact than that.`, steps, read: [first.when.line, second.when.line] };
    return { text: `${start(a.name)} comes first, in ${a.when.text}. Then ${b.name}, in ${b.when.text}.`, steps, read: [a.when.line, b.when.line] };
  }

  const { year, month, text, line } = first.when, n = month === null ? year - t.year : (year - t.year) * 12 + month - t.month;
  const unit = month === null ? 'year' : 'month', fact = sentence(line, text) ?? line;
  const how = n === 0 ? `That's this ${unit}` : n === 1 ? `That's next ${unit}` : n === -1 ? `That was last ${unit}` : n < 0 ? `That was ${-n} ${unit}s ago` : n === 2 && month === null ? "That's the year after next" : `That's in ${n} ${unit}s`;
  const steps = [`the sheet says ${text}`, todays, month === null ? `${year} minus ${t.year} is ${n}` : `from ${MONTHS[t.month]} ${t.year} to ${MONTHS[month]} ${year}: ${many(Math.abs(n), 'month')}${n < 0 ? ', and it is over' : ''}`];
  if (month !== null && n > 0 && /\b(days?|weeks?)\b/i.test(question)) {
    const days = Math.round((Date.UTC(year, month, 1) - Date.UTC(t.year, t.month, t.day)) / 86_400_000);
    return { text: `${how}: ${MONTHS[month]} ${year} starts in ${many(days, 'day')}. My sheet doesn't have the exact day. ${fact}`, steps: [...steps, `the first of ${MONTHS[month]} is ${many(days, 'day')} away`], read: [line] };
  }
  return { text: `${how}. ${n < 0 ? "My sheet may be behind, so ask her how it went. " : ''}${fact}`, steps, read: [line] };
}

// ---------- time zones ----------
function offset(zone: string, at: Date): number { // minutes ahead of UTC, summer time included
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(at).map((x) => [x.type, Number(x.value)]));
  return Math.round((Date.UTC(p['year']!, p['month']! - 1, p['day'], p['hour'], p['minute']) - at.getTime()) / 60_000);
}
const clock = (minutes: number): string => { const m = ((minutes % 1440) + 1440) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
const span = (minutes: number): string => and([Math.floor(minutes / 60) ? many(Math.floor(minutes / 60), 'hour') : '', minutes % 60 ? many(minutes % 60, 'minute') : ''].filter(Boolean));
const utc = (minutes: number): string => `UTC${minutes < 0 ? '-' : '+'}${clock(Math.abs(minutes)).replace(/:00$/, '')}`;

function times(message: string): { at: number; from: number; to: number | null } | null {
  const text = message.toLowerCase().replace(/\b([ap])\.m\.?/g, '$1m'), minutes = (h: string, m = '0', half = '') => ((Number(h) % 12) + (half === 'pm' || (!half && Number(h) >= 12 && Number(h) !== 24) ? 12 : 0)) * 60 + Number(m);
  const range = /\b(\d{1,2})(?::(\d\d))?\s*(am|pm)?\s*(?:to|till|until|-|–)\s*(\d{1,2})(?::(\d\d))?\s*(am|pm)?\b/.exec(text);
  if (range && Number(range[1]) <= 24 && Number(range[4]) <= 24) {
    const [, h1 = '', m1, half1, h2 = '', m2, half2] = range;
    const from = minutes(h1, m1, half1 ?? (half2 && Number(h1) < Number(h2) ? half2 : undefined));
    let to = minutes(h2, m2, half2);
    if (to <= from && !half2 && Number(h2) < 12) to += 720; // 9 to 5
    return { at: range.index, from, to };
  }
  const one = /\b(\d{1,2}):(\d\d)\s*(am|pm)?\b|\b(\d{1,2})\s*(am|pm)\b|\b(?:at|around|by)\s+(\d{1,2})\b(?!:\d|\s*(?:am|pm|%|months?|years?|days?|weeks?)\b)|\b(noon|midday|midnight)\b/.exec(text);
  if (!one) return null;
  if (one[7]) return { at: one.index, from: one[7] === 'midnight' ? 0 : 720, to: null };
  const h = one[1] ?? one[4] ?? one[6] ?? '0';
  return Number(h) <= 24 ? { at: one.index, from: minutes(h, one[2], one[3] ?? one[5]), to: null } : null;
}

const HER_SIDE = /\b(her time|for her|for neha|neha's time|her end|her side|ist|in india|india time|indian time|in pune)\b/g;
const MANY_ZONES = /\b(the us|usa|u\.s\.?|united states|america|canada|australia|russia|brazil)\b/i;

export function zone(message: string, places: Places, now: Date, hers: string | null): Worked | null {
  const names = Object.fromEntries(Object.entries(places).map(([n, p]) => [n, p.also])), all = find(message, names);
  const away = all.filter((p) => places[p.name]!.zone !== HOME), place = away[0], time = times(message), home = offset(HOME, now);
  const read = hers ? [hers] : [], right = `It's ${clock(Math.floor(now.getTime() / 60_000) + home)} for her right now.`;
  if (!place) {
    if (all[0]) return { text: `That's the same time zone as hers. ${right}`, steps: [`${all[0].name} is ${utc(home)}`, `so is she`], read };
    const wide = MANY_ZONES.test(message) ? 'That country has more than one time zone. ' : '';
    return { text: `${wide}Tell me a city and a time, and I'll work it out. ${hers ?? right}`, steps: [], read };
  }
  const there = offset(places[place.name]!.zone, now), ahead = home - there, apart = span(Math.abs(ahead)) || 'no time';
  const steps = [`${place.name} is ${utc(there)} today, she is ${utc(home)}`, `that's ${apart} apart`];
  const day = (shift: number) => (shift > 0 ? ', the next day' : shift < 0 ? ', the day before' : '');
  const office = !time && /\b(overlap|(working|office|business|work) (hours|day)|(work|cover|do|manage|handle) .{0,24}\bhours)\b/i.test(message), when = time ?? (office ? { at: 0, from: 540, to: 1020 } : null);
  if (!when) {
    if (!ahead) return { text: `Same time as ${place.name}. ${right}`, steps, read };
    return { text: `She's ${apart} ${ahead > 0 ? 'ahead of' : 'behind'} ${place.name}. ${right}`, steps, read };
  }
  // Whose clock is it? The first place named after the time, or else the last one before it.
  const said = [...away.map((p) => ({ at: p.at, her: false })), ...[...message.toLowerCase().matchAll(HER_SIDE)].map((m) => ({ at: m.index, her: true }))].sort((a, b) => a.at - b.at);
  const her = !office && (said.find((s) => s.at >= when.at) ?? said.filter((s) => s.at < when.at).at(-1))?.her === true, move = her ? -ahead : ahead;
  const was = when.to === null ? clock(when.from) : `${clock(when.from)} to ${clock(when.to)}`, is = when.to === null ? clock(when.from + move) : `${clock(when.from + move)} to ${clock(when.to + move)}`;
  const tail = when.to === null ? day(Math.floor((when.from + move) / 1440)) : '';
  return { text: her ? `${was} for her is ${is} in ${place.name}${tail}.` : `${was} in ${place.name} is ${is} for her${tail}.`, steps: [...steps, `${was} ${move < 0 ? 'minus' : 'plus'} ${apart} is ${is}`], read };
}

// ---------- counting ----------
const KIND = /^(.+) projects: (.+?)\.?$/;
export const kind = (line: string): { name: string; projects: string[] } | null => { const m = KIND.exec(line); return m ? { name: m[1]!, projects: m[2]!.split(/, | and /) } : null; };

export function count(lines: string[], total: number | null): Worked | null {
  const kinds = lines.flatMap((l) => kind(l) ?? []).sort((a, b) => b.projects.length - a.projects.length), [top, ...others] = kinds;
  if (!top) return null;
  const n = top.projects.length;
  if (!others.length) {
    const of = total ? `${n} of her ${total} projects ${n === 1 ? 'is' : 'are'}` : many(n, 'project') + (n === 1 ? ' is' : ' are');
    return { text: `${of} about ${top.name}: ${and(top.projects)}.`, steps: [`read the list of ${top.name} projects`, `counted the names: ${n}`], read: lines };
  }
  return { text: `${top.name} has the most, ${many(n, 'project')}. ${and(others.map((k) => `${k.name} has ${k.projects.length}`))}.`, steps: [...kinds.map((k) => `${k.name}: ${and(k.projects)}`), `counted them: ${and(kinds.map((k) => String(k.projects.length)))}`], read: lines };
}

// ---------- maths with her results ----------
export type Sum = [how: 'share' | 'times', a: number, b: number]; // which two numbers on the project's line, counted from 1
type Done = { name: string; how: Sum[0]; value: number; text: string; left: number; fact: string; steps: string[] };
const short = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, ''));

export function sum(items: { name: string; line: string; sum: Sum }[]): Worked | null {
  const done = items.flatMap(({ name, line, sum: [how, i, j] }): Done[] => {
    const numbers = line.match(/\d+(?:\.\d+)?/g) ?? [], x = numbers[i - 1], y = numbers[j - 1], a = Number(x), b = Number(y);
    if (x === undefined || y === undefined || !b) return [];
    const fact = sentence(line, x, y) ?? line;
    if (how === 'share') return [{ name, how, value: a / b, text: `${x} of ${y} is ${short((100 * a) / b)}%`, left: b - a, fact, steps: [`the numbers on the sheet: ${x} and ${y}`, `${x} divided by ${y} is ${(a / b).toFixed(3).replace(/\.?0+$/, '')}`, `${y} minus ${x} is ${short(b - a)}`] }];
    const r = a / b, near = Math.abs(r - Math.round(r)) < 0.01 || r >= 5;
    return [{ name, how, value: r, text: `${x} is ${Number.isInteger(r) ? '' : 'about '}${near ? Math.round(r) : short(r)} times ${y}`, left: 0, fact, steps: [`the numbers on the sheet: ${x} and ${y}`, `${x} divided by ${y} is ${short(r)}`] }];
  });
  const [one, two] = done;
  if (!one) return null;
  if (!two) return { text: `${one.text}${one.how === 'share' && one.left ? `, which leaves ${short(one.left)}` : ''}. ${one.fact}`, steps: one.steps, read: [one.fact] };
  const best = one.value === two.value ? null : one.value > two.value ? one : two;
  const verdict = one.how !== two.how ? '' : best ? ` ${best.name} is ahead, but they don't measure the same thing.` : " It's a tie, but they don't measure the same thing.";
  return { text: `${one.name}: ${one.text}. ${two.name}: ${two.text}.${verdict}`, steps: [`${one.name}: ${one.text}`, `${two.name}: ${two.text}`, ...(verdict ? ['compared the two'] : [])], read: [one.fact, two.fact] };
}

// ---------- does she fit the job? ----------
export type Sheet = { stack: string | null; used: Map<string, string>; window: string | null; student: string | null; classOf: string | null; tools: Names; places: Places };
export const stackOf = (line: string | null): string[] => (line ?? '').replace(/^Her stack: /, '').replace(/\.$/, '').replace(/ and /g, ', ').toLowerCase().split(', ').filter(Boolean);
const ASK_HER: [RegExp, string][] = [[/\b(salary|stipend|ctc|pay|compensation|paid)\b/i, 'pay'], [/\b(relocat\w*)\b/i, 'moving'], [/\b(on-?site|in.office|in.person|hybrid)\b/i, 'working on site'], [/\b(visa|work permit|sponsorship)\b/i, 'a visa'], [/\b(notice period)\b/i, 'a notice period'], [/\b(full.?time|permanent)\b/i, 'a full-time job']];

export function fit(message: string, now: Date, sheet: Sheet): Worked | null {
  const text = message.toLowerCase(), t = today(now), stack = stackOf(sheet.stack), checks: Check[] = [], say: string[] = [], read = new Set<string | null>();

  const names: Names = { ...sheet.tools };
  for (const s of stack) if (!Object.keys(names).some((k) => k.toLowerCase() === s)) names[s] = [s];
  const tools = find(message, names).map((x) => x.name), yes = tools.filter((x) => stack.includes(x.toLowerCase())), used = tools.filter((x) => !yes.includes(x) && sheet.used.has(x)), no = tools.filter((x) => !yes.includes(x) && !used.includes(x));
  yes.forEach((x) => checks.push({ what: x, ok: true, why: sheet.used.has(x) ? `on her list, shows up in ${sheet.used.get(x)}` : 'on her list' }));
  used.forEach((x) => checks.push({ what: x, ok: null, why: `not on her list, but it shows up in ${sheet.used.get(x)}` }));
  no.forEach((x) => checks.push({ what: x, ok: false, why: 'not on her list' }));
  if (tools.length) read.add(sheet.stack);
  const shows = (x: string) => `it shows up in ${sheet.used.get(x)}`;
  if (tools.length === 1) say.push(yes[0] ? `${yes[0]} is on her list.` : used[0] ? `${used[0]} isn't on her list, but ${shows(used[0])}.` : `${no[0]} isn't on her list.`);
  else if (tools.length) {
    if (!yes.length) say.push(`None of those are on her list: ${and(tools)}.`, ...used.slice(0, 2).map((x) => `But ${x} shows up in ${sheet.used.get(x)}.`));
    else {
      say.push(yes.length < tools.length ? `${yes.length} of ${tools.length} ${yes.length === 1 ? 'is' : 'are'} on her list: ${and(yes)}.` : `${tools.length === 2 ? 'Both' : `All ${tools.length}`} are on her list: ${and(yes)}.`);
      used.slice(0, 2).forEach((x) => say.push(`${x} isn't, but ${shows(x)}.`));
      if (no.length) say.push(`${and(no)} ${no.length === 1 ? "isn't" : "aren't"}.`);
    }
  }

  // how long, and from when
  const [, least, most] = /(\d+) to (\d+) month/.exec(sheet.window ?? '') ?? [], starts = dates(sheet.window ?? '')[0];
  const word = new RegExp(`\\b(\\d{1,2}|${NUMBERS.slice(1).join('|')})(?:\\s*(?:-|–|to)\\s*(\\d{1,2}))?[\\s-]*(month|week)s?\\b`).exec(text);
  if (word && least && most) {
    const n = Number(word[2] ?? (NUMBERS.includes(word[1]!) ? NUMBERS.indexOf(word[1]!) : word[1])), low = word[2] ? Number(word[1]) : n, week = word[3] === 'week', size = week ? n / 4.345 : n, small = week ? low / 4.345 : low;
    const what = `${word[2] ? `${low} to ` : ''}${many(n, word[3]!)}`, wants = `the ${least} to ${most} ${week ? 'months ' : ''}she's looking for`;
    const ok = size >= Number(least) - 0.3 && small <= Number(most) + 0.3;
    read.add(sheet.window);
    checks.push({ what, ok: ok || null, why: ok ? `fits ${wants}` : `${size > Number(most) ? 'longer' : 'shorter'} than ${wants}` });
    say.push(ok ? `${start(what)} fits ${wants}.` : `${start(what)} is ${size > Number(most) ? 'longer' : 'shorter'} than ${wants}, so ask her.`);
  }
  if (starts && starts.month !== null) {
    const m = new RegExp(`\\b(${MONTHS.map((x) => `${x.slice(0, 3)}(?:${x.slice(3) || '(?!\\w)'})?`).join('|')})\\b\\.?,?\\s*(20\\d\\d)?`, 'i').exec(text), summer = /\bsummer\b\s*(20\d\d)?/.exec(text), soon = /\b(asap|immediately|immediate|right away|right now|this month)\b/.test(text) ? 0 : /\bnext month\b/.test(text) ? 1 : -1;
    const plain = m && (m[1] !== 'may' || m[2] || /\b(from|in|start|starts|starting|begin|beginning|by|since|mid|early|late|end of|1st?|of)\s*$/.test(text.slice(0, m.index).trimEnd())) ? m : null;
    const month = plain ? MONTHS.findIndex((x) => x.toLowerCase().startsWith(plain[1]!.slice(0, 3))) : summer ? 5 : soon >= 0 ? (t.month + soon) % 12 : -1;
    if (month >= 0) {
      const given = Number(plain?.[2] ?? summer?.[1] ?? 0), year = given || t.year + (month < t.month ? 1 : 0), at = year * 12 + month, from = starts.year * 12 + starts.month, last = from + (/ or /.test(starts.text) ? 1 : 0);
      const what = plain ? `${MONTHS[month]} ${year}` : summer ? `summer ${year}` : soon ? 'next month' : 'right away', ok = at >= from && at <= last;
      read.add(sheet.window);
      checks.push({ what, ok: ok || null, why: ok ? 'when she wants to start' : `${at < from ? 'before' : 'after'} she wants to start: ${starts.text}` });
      say.push(ok ? `${start(what)} is when she wants to start.` : `${start(what)} is ${at < from ? 'before' : 'after'} she wants to start, which is ${starts.text}.`);
    }
  }

  // where, and the things a sheet of facts can't settle
  const place = find(message, Object.fromEntries(Object.entries(sheet.places).map(([n, p]) => [n, p.also])))[0];
  if (place) {
    const ahead = offset(HOME, now) - offset(sheet.places[place.name]!.zone, now), hours = `9:00 to 17:00 there is ${clock(540 + ahead)} to ${clock(1020 + ahead)} for her`;
    checks.push({ what: place.name, ok: ahead ? null : true, why: ahead ? hours : 'the same time zone as hers' });
    say.push(ahead ? `9:00 to 17:00 in ${place.name} is ${clock(540 + ahead)} to ${clock(1020 + ahead)} for her.` : `${place.name} is in her time zone.`);
  }
  if (sheet.student && /\b(bachelor|b\.?tech|undergrad|pursuing|enrolled|currently studying|degree in|final.year|students?)\b/.test(text)) read.add(sheet.student), checks.push({ what: 'a student', ok: true, why: `computer engineering${sheet.classOf ? `, class of ${sheet.classOf}` : ''}` });
  const years = /(\d{1,2})\s*\+?\s*(?:(?:-|–|to)\s*\d{1,2}\s*\+?\s*)?(?:years?|yrs?)\b/.exec(text);
  if (years && /exp/.test(text) && sheet.student) {
    read.add(sheet.student);
    checks.push({ what: `${many(Number(years[1]), 'year')} of experience`, ok: null, why: `she is still a student${sheet.classOf ? `, class of ${sheet.classOf}` : ''}` });
    say.push(`You asked for ${many(Number(years[1]), 'year')} of experience. She is still a student${sheet.classOf ? `, class of ${sheet.classOf}` : ''}.`);
  }
  const open = ASK_HER.flatMap(([words, what]) => (words.test(text) ? [what] : []));
  open.forEach((what) => checks.push({ what, ok: null, why: 'not on my sheet, so ask her' }));
  if (open.length) say.push(`My sheet says nothing about ${and(open)}, so ask her.`);

  if (!checks.length) return null;
  const tally = [[true, 'yes'], [false, 'no'], [null, 'to ask her about']].flatMap(([ok, label]) => { const n = checks.filter((c) => c.ok === ok).length; return n ? [`${n} ${label}`] : []; });
  return { text: say.join(' '), steps: [`found in your message: ${checks.map((c) => c.what).join(', ')}`, 'looked each one up on the fact sheet', and(tally)], checks, read: [...read].filter((l): l is string => l !== null) };
}
