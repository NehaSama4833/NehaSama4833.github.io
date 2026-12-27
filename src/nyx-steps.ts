// The sums behind Nyx's answers. Her brain picks which kind of sum a question needs and what it is about.
// The code in this file works it out from lines on the fact sheet and writes down every step, so anyone can check her.
// Nothing here knows a fact about Neha: take a line off the sheet and that part of the answer is gone, too.

export type Check = { what: string; ok: boolean | null; why: string }; // one thing a job asks for. null: something to ask Neha
export type Worked = { text: string; steps: string[]; read: string[]; checks?: Check[]; letter?: string }; // read: the fact-sheet lines it used. letter: how a letter to Neha about this job could start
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
const BEFORE_TOOL = /(^|[,/+&:;|()\n•·*\0]|(^|\s)[-–]|\b(and|or|know|knows|knowing|in|with|using|uses|use|need|needs|like|write|writes|learn|code|plus|vs|language|languages|skills|stack|is|our|strong|good|solid|great|excellent|advanced|basic|expert|proficient|requirements|required|tools|tech))[ \t]*$/;
const AFTER_TOOL = /^[a-z+#]+(\s*[,/&]?\s*\0|-(based|powered|driven|native|heavy|first)\b|\s+(language|developer|dev|engineer|programmer|programming|microservices?|backend|codebase|framework|scripts?|skills|sheets?)\b)/;
const NEXT_TO_TOOL = /\0[\s,/&+]*((and|or|plus)\s+)?$/;
const NEVER_A_TOOL = /^\S+\s+(to|ahead|live|back|home|through|over|beyond|away|further|there|quickly|fast|well|semester|term|break|season|20\d\d)\b|^excel in\b|^go\/no\b|^[a-z]+-(?!based|powered|driven|native|style|heavy|first|only)[a-z]/;
const RARELY_A_TOOL = /^\S+\s+(for|with|on|from|the|a|an|into|at)\b/;
const NOT_A_PLACE = /^(et al\b|est\.?,? ?(19|20)\d\d|cet (score|exam|rank|percentile)|german\b(?! (time|hours|office|team|clock|business|working|company|startup)))/; // "Vaswani et al.", "est. 2015"

export function find(message: string, names: Names): { name: string; at: number; end: number }[] {
  let text = message.toLowerCase().replace(/[\u2018\u2019]/g, "'");
  const hits: { name: string; at: number; end: number }[] = [];
  for (const [alias, name] of Object.entries(names).flatMap(([n, all]) => all.map((a): [string, string] => [a, n])).sort((a, b) => b[0].length - a[0].length)) {
    const safe = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    text = text.replace(new RegExp(`(?<![a-z0-9+#.])${safe}(?![a-z0-9+#]|\\.[a-z])`, 'g'), (word: string, at: number) => {
      const before = text.slice(Math.max(0, at - 40), at), after = text.slice(at, at + 40);
      if (NOT_A_PLACE.test(after)) return word;
      if (ALSO_WORDS.test(alias)) {
        const beside = NEXT_TO_TOOL.test(before); // "python and go" is about tools, whatever comes next
        if (NEVER_A_TOOL.test(after) || (!beside && RARELY_A_TOOL.test(after)) || !(beside || BEFORE_TOOL.test(before) || AFTER_TOOL.test(after))) return word;
      }
      hits.push({ name, at, end: at + word.length });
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

// The months in a message. "You may apply" is no month, "15 may" is.
type Month = { month: number; year: number; before: string; at: number };
const MONTH = /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b\.?,?(?:\s*(?:\d{1,2}(?:st|nd|rd|th)?,?\s+)?(20\d\d)|\s?'(\d\d)\b)?/g;
function months(text: string): Month[] {
  const all = [...text.toLowerCase().matchAll(MONTH)].flatMap((m): Month[] => {
    const before = text.slice(0, m.index).toLowerCase(), after = text.slice(m.index + m[0].length).toLowerCase(), year = Number(m[2] ?? (m[3] ? `20${m[3]}` : 0));
    if (m[1] === 'may' && !year && !/(\b(from|in|starts?|starting|begins?|beginning|by|since|mid|early|late|end of|of|this|next|until|till|to|between|\d{1,2}(st|nd|rd|th)?)|[-–/])\s*$/.test(before) && !/^\s*(or june|to\b|june|-|–|\/|\d)/.test(after)) return [];
    return [{ month: MONTHS.findIndex((x) => x.toLowerCase().startsWith(m[1]!.slice(0, 3))), year, before, at: m.index }];
  });
  for (let i = all.length - 2; i >= 0; i--) { // "Jan-June 2028" and "May or June 2027": the year is said only once
    const a = all[i]!, b = all[i + 1]!;
    if (!a.year && b.year && /^[a-z]+\.?\s*(to|till|until|through|or|and|[-–/,&])\s*$/.test(b.before.slice(a.at))) a.year = b.year - (b.month < a.month ? 1 : 0);
  }
  return all;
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
    const gap = Math.abs(place(first.when) - place(second.when)), apart = first.when.month === null || second.when.month === null ? '' : many(gap, 'month');
    const steps = [`${first.name}: ${first.when.text}`, `${second.name}: ${second.when.text}`, `put the two in order${apart && !same ? `: ${apart} apart` : ''}`];
    if (same) return { text: `Both are in ${first.when.month === null ? first.when.year : second.when.text}, and my sheet isn't more exact than that.`, steps, read: [first.when.line, second.when.line] };
    return { text: `${start(a.name)} comes first, in ${a.when.text}. Then ${b.name}, in ${b.when.text}.${apart ? ` That's ${apart} apart.` : ''}`, steps, read: [a.when.line, b.when.line] };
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
  return Date.UTC(p['year']!, p['month']! - 1, p['day'], p['hour'], p['minute']) / 60_000 - Math.floor(at.getTime() / 60_000); // whole minutes: the seconds on the clock don't count
}
const clock = (minutes: number): string => { const m = ((minutes % 1440) + 1440) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
const span = (minutes: number): string => and([Math.floor(minutes / 60) ? many(Math.floor(minutes / 60), 'hour') : '', minutes % 60 ? many(minutes % 60, 'minute') : ''].filter(Boolean));
const utc = (minutes: number): string => `UTC${minutes < 0 ? '-' : '+'}${clock(Math.abs(minutes)).replace(/:00$/, '')}`;

// "9 a.m.", "9.30 am" and "8 in the evening", all written the same way.
const tidy = (message: string): string => message.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\b([ap])\.m\b\.?/g, '$1m').replace(/\b(\d{1,2})\.([0-5]\d)(?=\s*(?:am|pm|hrs)\b)/g, '$1:$2')
  .replace(/\b(\d{1,2}(?::\d\d)?)(?:\s*o'?clock)?\s*(?:in the |at )?(morning|afternoon|evening|night|tonight)\b/g, (_, h: string, part: string) => `${h} ${part === 'morning' ? 'am' : 'pm'}`);

function times(text: string): { at: number; end: number; from: number; to: number | null } | null {
  const minutes = (h: string, m = '0', half = '') => ((Number(h) % 12) + (half === 'pm' || (!half && Number(h) >= 12 && Number(h) !== 24) ? 12 : 0)) * 60 + Number(m);
  const range = /\b(\d{1,2})(?::(\d\d))?\s*(am|pm)?\s*(?:to|till|until|-|–)\s*(\d{1,2})(?::(\d\d))?\s*(am|pm)?\b/.exec(text) ?? /\bbetween (\d{1,2})(?::(\d\d))?\s*(am|pm)? and (\d{1,2})(?::(\d\d))?\s*(am|pm)?\b/.exec(text);
  if (range && Number(range[1]) <= 24 && Number(range[4]) <= 24) {
    const [all, h1 = '', m1, half1, h2 = '', m2, half2] = range;
    const from = minutes(h1, m1, half1 ?? (half2 && Number(h1) < Number(h2) && Number(h2) !== 12 ? half2 : undefined));
    let to = minutes(h2, m2, half2);
    if (to <= from && !half2 && Number(h2) < 12) to += 720; // 9 to 5
    return { at: range.index, end: range.index + all.length, from, to };
  }
  const one = /\b(\d{1,2}):(\d\d)\s*(am|pm)?\b|\b(\d{1,2})\s*(am|pm)\b|\b(?:at|around|by)\s+(\d{1,2})\b(?!:\d|\s*(?:am|pm|%|months?|years?|days?|weeks?)\b)|\b(noon|midday|midnight)\b/.exec(text);
  if (!one) return null;
  const at = one.index, end = at + one[0].length;
  if (one[7]) return { at, end, from: one[7] === 'midnight' ? 0 : 720, to: null };
  const h = one[1] ?? one[4] ?? one[6] ?? '0';
  return Number(h) <= 24 && Number(one[2] ?? 0) < 60 ? { at, end, from: minutes(h, one[2], one[3] ?? one[5]), to: null } : null;
}

const HER_SIDE = /\b(her time|her clock|for her|for neha|neha's time|her end|her side|ist|in india|india time|indian time|in pune)\b/g;
const US = /\b(the us|usa|u\.s\.a?|united states|america|(?:us|american)(?= (?:hours|time|times|timings|shifts?|office|working|business|team|based|clients?|company)))\b/;
const MANY_ZONES = /\b(canada|australia|russia|brazil)\b/;
// "9am in London" is London's time. "9am, what's that in London" asks for London's time, so the 9am is hers.
const ASKS = /\b(what|whats|which|how|when|convert\w*|translates?)\b|[=>→?]/, ASKS_HER = /\b(what|whats|which|how|when|convert\w*|translates?|that|too|early|late|ok|okay|fine|good|works?|suits?|possible|alright|convenient|doable)\b|[=>→?]/;

export function zone(message: string, places: Places, now: Date, hers: string | null): Worked | null {
  const text = tidy(message), names = Object.fromEntries(Object.entries(places).map(([n, p]) => [n, p.also])), all = find(text, names);
  const away = all.filter((p) => places[p.name]!.zone !== HOME), place = away[0], time = times(text), t = today(now);
  // A meeting in July happens in summer time, even if it's December now.
  const named = months(text)[0], day = named ? new Date(Date.UTC(named.year || t.year + (named.month < t.month ? 1 : 0), named.month, 15, 12)) : now, on = named ? `in ${MONTHS[named.month]}` : 'today';
  const home = offset(HOME, day), read = hers ? [hers] : [], ticks = clock(Math.floor(now.getTime() / 60_000) + home), right = `It's ${ticks} for her right now.`, herClock = `her clock says ${ticks}`;
  const office = !time && /\b(overlap|(working|office|business|work) (hours|day)|(work|cover|do|manage|handle) .{0,24}\bhours|us hours)\b/.test(text), when = time ?? (office ? { at: 0, end: 0, from: 540, to: 1020 } : null);
  const show = (move: number) => (when === null ? '' : when.to === null ? clock(when.from + move) : `${clock(when.from + move)} to ${clock(when.to + move)}`);
  if (!place) {
    if (all[0]) return { text: `That's the same time zone as hers. ${right}`, steps: [`${all[0].name} is ${utc(home)}`, 'so is she', herClock], read };
    const coasts = US.test(text) ? ['New York', 'San Francisco'].filter((c) => places[c]).map((c) => ({ c, there: offset(places[c]!.zone, day) })) : [];
    if (when && coasts.length === 2) {
      return { text: `The US has more than one time zone. ${show(0)} in ${and(coasts.map(({ c, there }, i) => `${i ? 'in ' : ''}${c} is ${show(home - there)}`))} for her.`, steps: [...coasts.map(({ c, there }) => `${c} is ${utc(there)} ${on}`), `she is ${utc(home)}`, ...coasts.map(({ there }) => `${show(0)} plus ${span(home - there)} is ${show(home - there)}`)], read };
    }
    const wide = coasts.length || MANY_ZONES.test(text) ? 'That country has more than one time zone. ' : '';
    return { text: `${wide}Tell me a big city and a time, and I'll work it out. ${right}${hers ? ` ${hers}` : ''}`, steps: [herClock], read };
  }
  const late = (minutes: number) => (when === null || when.to !== null || (minutes >= 0 && minutes < 1440) ? '' : minutes < 0 ? ', the day before' : ', the next day');
  if (away[1] && !/\b(she|her|hers|neha)\b/.test(text)) { // two cities, and she isn't in the question
    const [a, b] = [place.name, away[1].name], one = offset(places[a]!.zone, day), two = offset(places[b]!.zone, day), gap = two - one, steps = [`${a} is ${utc(one)} ${on}`, `${b} is ${utc(two)} ${on}`];
    if (when) return { text: `${show(0)} in ${a} is ${show(gap)} in ${b}${late(when.from + gap)}. That's ${show(home - one)} for Neha${late(when.from + home - one)}.`, steps: [...steps, `Neha is ${utc(home)}`], read };
    return { text: gap ? `${start(b)} is ${span(Math.abs(gap))} ${gap > 0 ? 'ahead of' : 'behind'} ${a}.` : `${start(a)} and ${b} have the same time.`, steps, read: [] };
  }
  const there = offset(places[place.name]!.zone, day), ahead = home - there, apart = span(Math.abs(ahead)) || 'no time';
  const steps = [`${place.name} is ${utc(there)} ${on}, she is ${utc(home)}`, `that's ${apart} apart`];
  if (!when) {
    steps.push(herClock);
    if (!ahead) return { text: `Same time as ${place.name}. ${right}`, steps, read };
    return { text: `She's ${apart} ${ahead > 0 ? 'ahead of' : 'behind'} ${place.name}. ${right}`, steps, read };
  }
  // Whose clock is it? The first one named after the time, unless that's the one asked about. Or else the last one before it.
  const said = [...away.map((p) => ({ at: p.at, her: false })), ...[...text.matchAll(HER_SIDE)].map((m) => ({ at: m.index, her: true }))].sort((a, b) => a.at - b.at);
  const after = said.find((s) => s.at >= when.at), asked = after !== undefined && (after.her ? ASKS_HER : ASKS).test(text.slice(when.end, after.at));
  const her = !office && (after ? after.her !== asked : said.at(-1)?.her === true), move = her ? -ahead : ahead;
  const tail = late(when.from + move);
  return { text: her ? `${show(0)} for her is ${show(move)} in ${place.name}${tail}.` : `${show(0)} in ${place.name} is ${show(move)} for her${tail}.`, steps: [...steps, `${show(0)} ${move < 0 ? 'minus' : 'plus'} ${apart} is ${show(move)}`], read };
}

// ---------- counting ----------
const KIND = /^(.+) projects: (.+?)\.?$/;
export const kind = (line: string): { name: string; projects: string[] } | null => { const m = KIND.exec(line); return m ? { name: m[1]!, projects: m[2]!.split(/, | and /) } : null; };

export const TOTAL = /\b(total|overall|altogether|in all|all together)\b/i;
export function count(lines: string[], total: number | null, question = ''): Worked | null {
  const kinds = lines.flatMap((l) => kind(l) ?? []).sort((a, b) => b.projects.length - a.projects.length), [top, ...others] = kinds;
  if (!top) return null;
  const n = top.projects.length;
  if (!others.length) {
    const of = total ? `${n} of her ${total} projects ${n === 1 ? 'is' : 'are'}` : many(n, 'project') + (n === 1 ? ' is' : ' are');
    const share = total && /%|\b(percent\w*|share|fraction|portion|part)\b/i.test(question) ? `${short((100 * n) / total)}%` : '';
    return { text: `${of} about ${top.name}: ${and(top.projects)}.${share ? ` That's ${share}.` : ''}`, steps: [`read the list of ${top.name} projects`, `counted the names: ${n}`, ...(share ? [`${n} divided by ${total} is ${share}`] : [])], read: lines };
  }
  const whole = total && TOTAL.test(question) ? `${total} in total. ` : '';
  return { text: `${whole}${top.name} has the most, ${many(n, 'project')}. ${and(others.map((k) => `${k.name} has ${k.projects.length}`))}.`, steps: [...kinds.map((k) => `${k.name}: ${and(k.projects)}`), `counted them: ${and(kinds.map((k) => String(k.projects.length)))}`], read: lines };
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
    if (how === 'share') return [{ name, how, value: a / b, text: `${x} of ${y} is ${short((100 * a) / b)}%`, left: b - a, fact, steps: [`the numbers on the sheet: ${x} and ${y}`, `${x} divided by ${y} is ${(a / b).toFixed(3).replace(/\.?0+$/, '')}, so ${short((100 * a) / b)}%`, `${y} minus ${x} is ${short(b - a)}`] }];
    const r = a / b, near = Math.abs(r - Math.round(r)) < 0.01 || r >= 5;
    return [{ name, how, value: r, text: `${x} is ${Number.isInteger(r) ? '' : 'about '}${near ? Math.round(r) : short(r)} times ${y}`, left: 0, fact, steps: [`the numbers on the sheet: ${x} and ${y}`, `${x} divided by ${y} is ${short(r)}${near && !Number.isInteger(r) ? `, so about ${Math.round(r)}` : ''}`] }];
  });
  const [one, two] = done;
  if (!one) return null;
  if (!two) return { text: `${one.text}${one.how === 'share' && one.left ? `, which leaves ${short(one.left)}` : ''}. ${one.fact}`, steps: one.steps, read: [one.fact] };
  const best = one.value === two.value ? null : one.value > two.value ? one : two;
  const verdict = one.how !== two.how ? '' : best ? ` ${best.name} is ahead, but they don't measure the same thing.` : " It's a tie, but they don't measure the same thing.";
  return { text: `${one.name}: ${one.text}. ${two.name}: ${two.text}.${verdict}`, steps: [`${one.name}: ${one.text}`, `${two.name}: ${two.text}`, ...(verdict ? ['compared the two'] : [])], read: [one.fact, two.fact] };
}

// ---------- does she fit the job? ----------
export type Sheet = { stack: string | null; used: Map<string, string>; window: string | null; student: string | null; classOf: string | null; cgpa: string | null; tools: Names; places: Places };
export const stackOf = (line: string | null): string[] => (line ?? '').replace(/^Her stack: /, '').replace(/\.$/, '').replace(/ and /g, ', ').toLowerCase().split(', ').filter(Boolean);
// What people ask for that the sheet says nothing about.
const ASK_HER: [RegExp, string][] = [[/\b(salary|stipend|ctc|lpa|pay(?! attention)|compensation|paid|\d+k|per hour)\b|[$€£₹]\s?\d|\/h(ou)?r\b/, 'pay'], [/\brelocat\w*\b/, 'moving'], [/\b(wfo|work from office|on[\s-]?site|in[\s-]office|in[\s-]person|hybrid(?! cloud| search| retrieval))\b/, 'working on site'], [/\b(visas?|work permit|sponsorship)\b/, 'a visa'], [/\bnotice period\b/, 'a notice period'], [/\b(full[\s-]?time|permanent)\b/, 'working full time'], [/\bpart[\s-]?time\b/, 'working part time'], [/\bbacklogs?\b/, 'backlogs']];
const num = (s: string): number => (NUMBERS.includes(s) ? NUMBERS.indexOf(s) : Number(s));

// From when. "Apply by 15 January" and "graduating in June 2028" are not when the job starts.
const STARTS = /\b(start\w*|begin\w*|join\w*|commenc\w*|onboard\w*|available)\b[^.;!?\n]{0,25}$/, FROM = /\bfrom\b[^.;!?\n]{0,12}$/, NO_START = /\b(appl(y|ications?)|deadline|clos(es|ing)|last date|posted|updated|published|due|expires?|founded|since|graduat\w*|batch|pass(ing|ed)?[\s-]?outs?|valid|shortlist\w*|interviews?|results?|cv|resumes?|submit|register)\b[^.;!?\n]{0,40}$|\b(before|by)\b[^.;!?\n]{0,8}$/;
// How long. "6 months of experience" and "within 2 weeks" are not how long the job is.
const LENGTH = new RegExp(`\\b(\\d{1,2}|${NUMBERS.slice(1).join('|')})\\)?(?:\\s*(?:-|–|to|or)\\s*(\\d{1,2})\\)?)?[\\s-]*(month|week)s?\\b`, 'g');
const NO_LENGTH_BEFORE = /(\b(within|every|last|past|next|each|per|in|after)( the)?|\bexperience\s*:?|\b(notice|probation)( period)?( is| of|:)?)\s*$/, NO_LENGTH_AFTER = /^['’]?\s*(of\s+)?((prior|relevant|work|professional|industry|practical|hands-on)\s+)*(experience|exp\b|notice|vacation|holidays?|leave|probation|ago|old)/;
function length(text: string): { low: number; high: number; unit: 'month' | 'week'; span?: string } | null {
  const all = [...text.matchAll(LENGTH)].filter((x) => !NO_LENGTH_BEFORE.test(text.slice(0, x.index)) && !NO_LENGTH_AFTER.test(text.slice(x.index + x[0].length)));
  const m = all.find((x) => /^\s*(long |paid |remote |full[\s-]?time )*(intern|contract|co-?op|placement|stay)/.test(text.slice(x.index + x[0].length)) || /\b(intern|internship|duration|contract|length|term)\b[^.;\n\d]{0,16}$/.test(text.slice(0, x.index))) ?? all[0];
  if (m) return { low: num(m[1]!), high: num(m[2] ?? m[1]!), unit: m[3] as 'month' | 'week' };
  const named = months(text); // "May to August" is about 4 months
  for (const [i, a] of named.entries()) {
    const b = named[i + 1];
    if (!b || NO_START.test(a.before) || !/^[a-z]+\.?,?\s*('?\d{2,4})?\s*(to|till|until|through|-|–)\s*((the )?(end|middle|start) of |mid[- ]|late |early )?$/.test(b.before.slice(a.at))) continue;
    const n = (a.year && b.year ? (b.year - a.year) * 12 + b.month - a.month : (b.month - a.month + 12) % 12) + 1;
    if (n > 0 && n <= 36) return { low: n, high: n, unit: 'month', span: `${MONTHS[a.month]} to ${MONTHS[b.month]}` };
  }
  return null;
}

const SEASONS = /\b(summer|winter|autumn|(?:fall|spring)(?= (?:20\d\d|intern|semester|term)))\b(?:[\s:–-]+(?:intern\w*|program\w*|training|of|semester|term))*[\s:–-]*(20\d\d)?/, FIRST: Record<string, number> = { spring: 2, summer: 5, autumn: 8, fall: 8, winter: 11 };
const NOW = /(?<!\bapply )\b(asap|immediately|immediate|right away)\b|\b(start|join|begin|available)\w*\b.{0,25}\b(right now|this month)\b/, SOON = /\b(start|join|begin|available)\w*\b.{0,25}\bnext month\b/;
function from(text: string, t: { year: number; month: number }): { month: number; year: number; what: string } | null {
  const all = months(text), likely = all.filter((x) => !NO_START.test(x.before)), m = all.find((x) => STARTS.test(x.before)) ?? likely.find((x) => FROM.test(x.before)) ?? likely[0], season = SEASONS.exec(text);
  const found = m ? { ...m, what: '' } : season ? { month: FIRST[season[1]!]!, year: Number(season[2] ?? 0), what: season[1]! } : NOW.test(text) ? { month: t.month, year: t.year, what: 'right away' } : SOON.test(text) ? { month: (t.month + 1) % 12, year: t.year + (t.month === 11 ? 1 : 0), what: 'next month' } : null;
  if (!found) return null;
  const year = found.year || t.year + (found.month < t.month ? 1 : 0);
  return { month: found.month, year, what: found.what === '' ? `${MONTHS[found.month]} ${year}` : season && !m ? `${found.what} ${year}` : found.what };
}

// "2027 batch", "graduating in 2027 or 2028", "class of 2028 or later"
const YEARS = `20\\d\\d(?:\\s*(?:,? or|,? and|,|/|-|–|&|to)\\s*(?:(?:${MONTHS.map((m) => `${m.slice(0, 3)}\\w*`).join('|').toLowerCase()})\\s+)?20\\d\\d)*`, LEAVERS = 'batch(?:es)?|class|graduat\\w*|grads?|pass(?:ing|ed)?[\\s-]?outs?|yop';
const BATCH = [new RegExp(`\\b(?:${LEAVERS})\\b([^\\d.;]{0,30})(${YEARS})([^.;,]{0,14})`), new RegExp(`()\\b(${YEARS})((?:\\s+\\w+){0,2}?\\s*(?:${LEAVERS})\\b)`)];
function batch(text: string): { what: string; has: (year: number) => boolean } | null {
  const m = BATCH.map((b) => b.exec(text)).find(Boolean);
  if (!m) return null;
  const [, lead = '', list = '', tail = ''] = m, years = (list.match(/20\d\d/g) ?? []).map(Number), low = Math.min(...years), high = Math.max(...years), between = /\d\s*(-|–|to)\s*\D{0,10}\d/.test(list) || /\bbetween\b/.test(lead), what = between ? `${low} to ${high}` : list;
  if (/\b(later|onwards?|beyond|above)\b|^\s*\+/.test(tail) || /\bafter\b/.test(lead)) return { what: `${what} or later`, has: (y) => (/\bafter\b/.test(lead) ? y > low : y >= low) };
  if (/\b(earlier|before)\b/.test(tail) || /\b(by|before|until)\b/.test(lead)) return { what: `${what} or earlier`, has: (y) => (/\bbefore\b/.test(lead) ? y < high : y <= high) };
  return { what, has: (y) => (between ? y >= low && y <= high : years.includes(y)) };
}

export function fit(message: string, now: Date, sheet: Sheet): Worked | null {
  const text = message.toLowerCase().replace(/[\u2018\u2019]/g, "'"), t = today(now), stack = stackOf(sheet.stack), checks: Check[] = [], say: string[] = [], read = new Set<string | null>();
  const check = (line: string | null, what: string, ok: boolean | null, why: string, ...words: string[]) => { read.add(line); checks.push({ what, ok, why }); say.push(...words); };

  // the tools, one by one
  const names: Names = { ...sheet.tools };
  for (const s of stack) if (!Object.keys(names).some((k) => k.toLowerCase() === s)) names[s] = [s];
  const hits = find(text, names), tools = hits.map((x) => x.name), yes = tools.filter((x) => stack.includes(x.toLowerCase()));
  const either = new Set<string>(); // "Go, Java or Python": one of them is enough
  hits.forEach((h, i) => {
    if (!hits[i + 1] || !/^\s*,?\s*(and\/)?or\s*$/.test(text.slice(h.end, hits[i + 1]!.at))) return;
    let first = i;
    while (first > 0 && /^\s*,\s*$/.test(text.slice(hits[first - 1]!.end, hits[first]!.at))) first--;
    const list = hits.slice(first, i + 2).map((x) => x.name);
    if (list.some((x) => yes.includes(x))) list.filter((x) => !yes.includes(x) && !sheet.used.has(x)).forEach((x) => either.add(x));
  });
  const enough = tools.filter((x) => either.has(x)), used = tools.filter((x) => !yes.includes(x) && !either.has(x) && sheet.used.has(x)), no = tools.filter((x) => !yes.includes(x) && !either.has(x) && !used.includes(x));
  const shows = (x: string) => `it shows up in ${sheet.used.get(x)}`;
  yes.forEach((x) => check(sheet.stack, x, true, sheet.used.has(x) ? `on her list, shows up in ${sheet.used.get(x)}` : 'on her list'));
  enough.forEach((x) => check(sheet.stack, x, null, `not on her list, but you said "or"`));
  used.forEach((x) => check(sheet.stack, x, null, `not on her list, but ${shows(x)}`));
  no.forEach((x) => check(sheet.stack, x, false, 'not on her list'));
  if (tools.length === 1) say.push(yes[0] ? `${yes[0]} is on her list.` : used[0] ? `${used[0]} isn't on her list, but ${shows(used[0])}.` : `${no[0]} isn't on her list.`);
  else if (tools.length) {
    if (!yes.length) say.push(`None of those are on her list: ${and(tools)}.`, ...(used.length > 2 ? [`But ${and(used)} show up in her projects.`] : used.map((x) => `But ${x} shows up in ${sheet.used.get(x)}.`)));
    else {
      say.push(yes.length < tools.length ? `${yes.length} of ${tools.length} ${yes.length === 1 ? 'is' : 'are'} on her list: ${and(yes)}.` : `${tools.length === 2 ? 'Both' : `All ${tools.length}`} are on her list: ${and(yes)}.`);
      if (enough.length) say.push(`${and(enough)} ${enough.length === 1 ? "isn't" : "aren't"}, but you said "or".`);
      if (used.length > 2) say.push(`${and(used)} aren't, but they show up in her projects.`);
      else used.forEach((x) => say.push(`${x} isn't, but ${shows(x)}.`));
      if (no.length) say.push(`${and(no)} ${no.length === 1 ? "isn't" : "aren't"}.`);
    }
  }

  // how long, and from when
  const [, least, most] = /(\d+) to (\d+) month/.exec(sheet.window ?? '') ?? [], starts = dates(sheet.window ?? '')[0], long = length(text), begin = from(text, t);
  if (long && least && most) {
    const week = long.unit === 'week', size = week ? long.high / 4.345 : long.high, small = week ? long.low / 4.345 : long.low;
    const what = `${long.low === long.high ? '' : `${long.low} to `}${many(long.high, long.unit)}`, wants = `the ${least} to ${most} ${week ? 'months ' : ''}she's looking for`, than = `${size > Number(most) ? 'longer' : 'shorter'} than ${wants}`;
    const ok = size >= Number(least) - 0.3 && small <= Number(most) + 0.3;
    if (long.span) check(sheet.window, long.span, ok || null, `about ${what}, ${ok ? `fits ${wants}` : than}`, `${long.span} is about ${what}, which ${ok ? `fits ${wants}.` : `is ${than}, so ask her.`}`);
    else check(sheet.window, what, ok || null, ok ? `fits ${wants}` : than, ok ? `${start(what)} fits ${wants}.` : `${start(what)} is ${than}, so ask her.`);
  }
  if (begin && starts && starts.month !== null) {
    const at = begin.year * 12 + begin.month, first = starts.year * 12 + starts.month, last = first + (/ or /.test(starts.text) ? 1 : 0), ok = at >= first && at <= last, side = at < first ? 'before' : 'after';
    check(sheet.window, begin.what, ok || null, ok ? 'when she wants to start' : `${side} she wants to start: ${starts.text}`, ok ? `${start(begin.what)} is when she wants to start.` : `${start(begin.what)} is ${side} she wants to start, which is ${starts.text}.`);
  }

  // her studies
  const still = `she is still a student${sheet.classOf ? `, class of ${sheet.classOf}` : ''}`, wanted = batch(text), hers = /CGPA is (.+?)\.?$/.exec(sheet.cgpa ?? '')?.[1];
  const ok = wanted !== null && sheet.classOf !== null && wanted.has(Number(sheet.classOf));
  if (wanted && sheet.classOf) {
    check(sheet.student, `the ${wanted.what} batch`, ok, `she is in the class of ${sheet.classOf}`, ok ? `She is in the class of ${sheet.classOf}, so the batch fits.` : `She is in the class of ${sheet.classOf}, so the batch doesn't fit.`);
  }
  const grade = /\b(c?gpa)\b[^.;\d]{0,25}(\d{1,2}(?:\.\d+)?)|(\d{1,2}(?:\.\d+)?)\s*(?:\+|or (?:above|more|higher)|and above|(?:\/|out of)\s*10)?\s*(c?gpa)\b/.exec(text);
  if (grade && hers) {
    const need = Number(grade[2] ?? grade[3]), scale = need <= 4 && (grade[1] ?? grade[4]) === 'gpa', enough = parseFloat(hers) >= need;
    if (scale || (need >= 5 && need <= 10)) check(sheet.cgpa, `${scale ? 'GPA' : 'CGPA'} ${need}`, scale ? null : enough, scale ? `hers is ${hers}, on another scale` : `hers is ${hers}`, scale ? `Her CGPA is ${hers}, which is another scale.` : `Her CGPA is ${hers}, ${enough ? `and you asked for ${need}` : `but you asked for ${need}`}.`);
  }
  if (sheet.student) {
    const degree = /\b(bachelor|b\.?\s?tech|b\.e\b|be\s?\/|b\.?\s?sc|undergrad\w*|degree)/.test(text);
    if (!degree && /\b(ph\.?\s?d|doctora\w+|master's|masters|m\.?\s?tech|m\.?\s?sc|post-?\s?graduates?|mba)\b/.test(text)) check(sheet.student, "a master's or PhD", null, still, `You asked for a master's or PhD. ${start(still)}.`);
    else if ((degree && ok) || /\b(pursuing|enrolled|currently studying|undergrad\w*|final.year|pre-?final|students?)\b/.test(text)) check(sheet.student, 'a student', true, `Computer Science and Engineering${sheet.classOf ? `, class of ${sheet.classOf}` : ''}`);
    else if (degree) check(sheet.student, 'a degree', null, still);
    const years = /(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*\d{1,2}\s*\+?\s*)?(?:years?|yrs?)\b[^.;\n]{0,45}?\bexp(?:erience|\b)|\bexp(?:erience|\b)[^.;\n\d]{0,20}(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*\d{1,2}\s*)?(?:years?|yrs?)\b/.exec(text), n = Number(years?.[1] ?? years?.[2] ?? 0);
    if (years && n) check(sheet.student, `${many(n, 'year')} of experience`, null, still, `You asked for ${many(n, 'year')} of experience. ${start(still)}.`);
  }

  // where: office hours there, on her clock, in the month she would start
  const month = begin ?? (starts && starts.month !== null ? { year: starts.year, month: starts.month } : null), day = month ? new Date(Date.UTC(month.year, month.month, 15, 12)) : now, zones = new Set<string>();
  const cities = find(text, Object.fromEntries(Object.entries(sheet.places).map(([n, p]) => [n, p.also]))).filter((p) => { const z = sheet.places[p.name]!.zone; return !zones.has(z) && zones.add(z); });
  for (const { name } of cities.slice(0, 3)) {
    const { zone: z } = sheet.places[name]!, ahead = offset(HOME, day) - offset(z, day), hours = `${clock(540 + ahead)} to ${clock(1020 + ahead)} for her${month && offset(z, day) !== offset(z, now) ? ` in ${MONTHS[month.month]}` : ''}`;
    check(null, name, ahead ? null : true, ahead ? `9:00 to 17:00 there is ${hours}` : 'the same time zone as hers', ahead ? `9:00 to 17:00 in ${name} is ${hours}.` : `${name} is in her time zone.`);
  }

  const open = ASK_HER.flatMap(([words, what]) => (words.test(text) ? [what] : []));
  open.forEach((what) => check(null, what, null, 'not on my sheet, so ask her'));
  if (open.length) say.push(`My sheet says nothing about ${and(open)}, so ask her.`);

  const when = begin && (/^(right|next)/.test(begin.what) ? begin.what : `in ${begin.what}`), job = [tools.length ? `it needs ${and(tools)}` : '', long ? `it's for ${long.low === long.high ? '' : `${long.low} to `}${many(long.high, long.unit)}` : '', when ? `it starts ${when}` : '', cities.length ? `it's in ${and(cities.slice(0, 3).map((c) => c.name))}` : ''].filter(Boolean);

  if (!say.length) return null; // nothing to tell: "a student" alone is no job
  const tally = [[true, 'yes'], [false, 'no'], [null, 'to ask her about']].flatMap(([ok, label]) => { const n = checks.filter((c) => c.ok === ok).length; return n ? [`${n} ${label}`] : []; });
  return { text: say.join(' '), steps: [`found in your message: ${checks.map((c) => c.what).join(', ')}`, 'looked each one up on the fact sheet', and(tally)], checks, ...(job.length > 1 || tools.length > 1 ? { letter: `I have a role for you. ${start(and(job))}.` } : {}), read: [...read].filter((l): l is string => l !== null) };
}
