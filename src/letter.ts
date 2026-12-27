// The letter writer behind the chat on the Contact page. No AI, just careful rules: it tells a name from a
// message, and turns "draft a letter to ask neha if she's free on 27th dec" into a letter you'd actually send.
// The visitor always sees the draft and can change it before anything leaves their browser.

export type Who = { name: string; org: string; rest: string }; // rest: whatever they said after their name

export const REASONS = ['Hiring an intern', 'Research collab', 'Speaking invite', 'Just saying hi'];

const tidy = (t: string): string => t.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, ' ').replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim();
const set = (words: string): Set<string> => new Set(words.split(' '));

// ---------- is it a name? ----------
const NEVER = set('a about afternoon am and any anything are ask asking at because but contact could did does draft email evening event for from get give hello help her here hey hi hire hiring how i idk if interested internship intern invite is it job just know later letter let like looking mail make me meet meeting message morning nah naa name need night no none nope not nothing now nyx of ok okay or organising organizing our please pls project question reaching role say send she skip some someone speak start student sure talk tell test thank thanks that the there this to today tomorrow urgent want was we what when where who why with work working wow would write writing yeah yep yes yo you your bye cool nice haha hmm huh lol');
const RARELY = set('an be by can data do free good great in love may my on see so will'); // Will Smith, An Nguyen, My Linh
const NOT_A_PLACE = set('i we want would like is am are have need she her you to please can could my our');

function isName(t: string): boolean {
  const words = t.split(' ');
  if (!t || t.length > 40 || words.length > 5) return false;
  if (!/^[\p{L}\p{M}][\p{L}\p{M}.'-]*( [\p{L}\p{M}][\p{L}\p{M}.'-]*)*$/u.test(t) && !(words.length < 3 && /^[\p{L}\p{M}\p{N}_. '-]*\p{L}[\p{L}\p{M}\p{N}_. '-]*$/u.test(t))) return false;
  const low = words.map((w) => w.toLowerCase());
  if (low.some((w) => NEVER.has(w))) return false;
  const rare = low.filter((w) => RARELY.has(w)).length;
  if (rare && words.length > 2) return false;
  return rare < words.length || (words.length === 1 && /^\p{Lu}/u.test(t));
}

const nice = (name: string): string =>
  name === name.toLowerCase() || (name.length > 3 && name === name.toUpperCase()) ? name.toLowerCase().replace(/(^|[ .'-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()) : name;

const place = (org: string): string => (org === org.toLowerCase() && org.split(' ').length < 4 ? org.split(' ').map((w) => SPELL[w] ?? w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : org);

export function readName(text: string): Who | null {
  if (/^(?:hi+|hey+|hello|dear)\W+neha\b/i.test(text)) return null; // the start of a message
  const t = tidy(text)
    .replace(/^(?:(?:hi+|hey+|hello|namaste)\b[\s,!.]*)?(?:nyx\b[\s,!.]*)?(?:(?:i'?m|i am|my name is|my name's|name's|name is|names|this is|it's|its|it is|call me|you can call me)\s+(?:me[\s,]+)?)?/i, '')
    .replace(/\s+here(?=\s+(?:from|at)\b|\s*,|$)/i, '').replace(/[\s.!,;:?]+$/, (end) => (end.includes('?') ? '?' : ''));
  if (isName(t)) return { name: nice(t), org: '', rest: '' };
  const mail = t.match(/^([a-z._-]+)\d*@[\w-]+(?:\.[\w-]+)+$/i);
  if (mail) return { name: nice(tidy(mail[1]!.replace(/[._-]+/g, ' ')).toLowerCase()), org: '', rest: '' };
  // the first place where a name could end: "Meera, IIT Bombay", but not after "Dr." or "A."
  const m = [...t.matchAll(/\s+(?:from|at|with|and|&|-|\u2013|\u2014)\s+|\s*[,(|;]\s*|[.!]\s+/gi)].map((c) => ['', t.slice(0, c.index), c[0], t.slice(c.index + c[0].length)])
    .find(([, who = '', cut = '']) => isName(who) && !(/\./.test(cut) && /(?:^| )(?:dr|mr|mrs|ms|prof|sir|er|\p{L})$/iu.test(who)));
  if (!m) return null;
  const name = nice(m[1]!), joint = m[2]!, other = m[3]!.replace(/\)$/, '');
  if (/and|&/i.test(joint) && isName(other)) return { name: `${name} & ${nice(other)}`, org: '', rest: '' };
  const isPlace = (p: string) => p.length <= 50 && p.split(' ').length <= 6 && !p.toLowerCase().split(/[^a-z']+/).some((w) => NOT_A_PLACE.has(w));
  if (!/and|&|[;.!]/i.test(joint)) {
    if (isPlace(other) && !/[,;.!?]/.test(other)) return { name, org: place(other), rest: '' };
    const n = other.match(/^(.+?)(?:\s*[,;.!)]|\s+and)\s+(.+)$/i);
    if (n && isPlace(n[1]!)) return { name, org: place(n[1]!), rest: n[2]! };
  }
  return { name, org: '', rest: other };
}

export const wantsNoName = (text: string): boolean => /^(no|nope|nah|naa|skip|none|nobody|anonymous|anon|prefer not|rather not|secret|not telling|i won't|idk)\b/i.test(tidy(text));
export const asksWhy = (text: string): boolean => /\bwhy\b|\bwhat for\b|need my name/i.test(text);
// "ok", "what?", "9876543210": nothing to sign with, and nothing to put in a letter either
export const saysNothing = (text: string): boolean => { const t = tidy(text).toLowerCase(); return !/\p{L}/u.test(t) || (t.split(' ').length < 3 && t.replace(/[^\p{L}\p{M} ]/gu, '').split(' ').every((w) => NEVER.has(w) && !/^(hire|hiring|invite|help|internship|collab|event|job|meet|meeting|speak|talk)$/.test(w))); };

// "What should I tell her?", "any ideas?", "idk what to write": they want help, that is not the message
export const wantsIdeas = (text: string): boolean => {
  const t = tidy(text).toLowerCase().replace(/^(?:(?:hm+|um+|uh+|well|so|ok|okay|ah|haha|lol|bro|nyx|but)\b[\s,.!]*)+/, '');
  if (t.split(' ').length > 14) return false;
  return /\bwh?at (?:else )?(?:should|can|could|do|shall|would|must) (?:i|we) (?:even )?(?:say|tell|write|ask|put|add|send|talk)\b|\bhow (?:should|do|can|could) (?:i|we) (?:start|begin|write|word|phrase|say)\b|\bwhat to (?:say|tell|write|ask|put|add)\b/.test(t)
    || /\b(?:any|more|got any|(?:need|want)(?: some)?) (?:\w+ )?(?:ideas?|suggestions?|examples?|tips)\b|\b(?:give|show|gimme|tell) (?:me )?(?:an? |some |any )?(?:\w+ )?(?:ideas?|suggestions?|examples?|tips?)\b|^(?:some )?(?:ideas?|suggestions?|examples?|help(?: me)?(?: please| pls)?)\W*$/.test(t)
    || /^(?:idk|i (?:do not|don'?t|dont) (?:really )?know|no idea|no clue|(?:i'?m |im )?not sure)\W*(?:yet|what|how|really|man|bro|tbh)?\W*$/.test(t) || /\byou (?:decide|choose|pick)\b|\bsuggest (?:something|me|one)\b|\bsurprise (?:me|her)\b/.test(t);
};
// Something Nyx may be able to answer herself, before it goes into a letter
export const isQuestion = (text: string): boolean => {
  const t = tidy(text).toLowerCase();
  return t.split(' ').length < 26 && (/\?\W*$/.test(t) || /^(?:so |and |but |ok |hey |nyx )*(?:who|what|whats|when|where|why|how|which|is|are|does|do|did|can|has|have|will)\b (?!you (?:please |pls )?(?:tell|ask|write|send|let|draft|invite|forward|say))/.test(t)) && !isLetterRequest(text);
};
export const IDEAS: Record<string, string[]> = {
  'Hiring an intern': ['I have an internship she might like', 'What kind of work is she looking for?', 'Is she free for a short call this week?'],
  'Research collab': ['I have an idea for a study', 'I have a question about one of her experiments', 'Is she free for a short call this week?'],
  'Speaking invite': ["I'd like to invite her to speak at our event", 'Which topics does she like to talk about?', 'Is she free for a short call this week?'],
  any: ['I just wanted to say I love her website', 'I have a question about one of her projects', 'Is she free for a short call this week?'],
};

// ---------- what is it about? ----------
export function readReason(text: string): string {
  const t = tidy(text).toLowerCase();
  if (/^(hi+|hey+|hello|yo|sup|namaste)\W*$|\b(say|saying|tell her|tell neha) (hi|hello|hey)\b/.test(t)) return 'Just saying hi';
  if (/\b(speak\w*|talks?|keynote|session|workshop|event|conference|meetup|panel|webinar|podcast|fest|hackathon|invit\w*)\b/.test(t)) return 'Speaking invite';
  if (/\b(hir(e|ing)|intern\w*|jobs?|roles?|position|recruit\w*|vacancy|openings?)\b/.test(t)) return 'Hiring an intern';
  if (/\b(research|collab\w*|papers?|study|co-?author\w*)\b/.test(t)) return 'Research collab';
  return '';
}

// ---------- her words, his words, your words ----------
// People talk to Nyx about Neha ("ask her if she's free"). A letter talks to Neha ("are you free").
const HER = "(?:her|neha(?: sharma)?(?: ma'?am)?)"; // however they refer to Neha
const VERB: Record<string, string> = { goes: 'go', teaches: 'teach' };
function toYou(t: string): string {
  const swap: Record<string, string> = { is: 'are', was: 'were', has: 'have', does: 'do', "isn't": "aren't", "wasn't": "weren't", "hasn't": "haven't", "doesn't": "don't" };
  return t
    .replace(/\bneha(?: sharma)?'s\b/gi, 'your').replace(/\bneha(?: sharma)?\b/gi, 'you')
    .replace(/\bshe's (?=(?:been|got|gone|done|had|made|worked|given|spoken)\b)/gi, "you've ").replace(/\bshe's\b/gi, "you're").replace(/\bshe'(d|ll)\b/gi, "you'$1")
    .replace(/\b(is|was|has|does|isn't|wasn't|hasn't|doesn't) (?:she|you)\b/gi, (_, v: string) => `${swap[v.toLowerCase()]} you`)
    .replace(/\b(?:she|you) (is|was|has|does|isn't|wasn't|hasn't|doesn't)\b/gi, (_, v: string) => `you ${swap[v.toLowerCase()]}`)
    .replace(/\bshe (wants|likes|needs|thinks|works|speaks|comes|gives|takes|loves|knows|feels|agrees|prefers|lives|plans|offers|accepts|mentors|teaches|goes)\b/gi, (_, v: string) => `you ${VERB[v.toLowerCase()] ?? v.toLowerCase().slice(0, -1)}`)
    .replace(/\bshe\b/gi, 'you').replace(/\bherself\b/gi, 'yourself').replace(/\bhers\b/gi, 'yours')
    .replace(/\bher\b(?=\s+(?:to|at|in|on|for|about|if|that|and|or|with|by|as|a|an|the|know|when|what|how|because|before|after|from|is|was|so|but|again|today|tomorrow|soon|directly|please|back|here|there|over|out|up|too|also|first|next|my|our|this|these|those|some|more)\b|\s*[.,!?;:)]|\s*$)/gi, 'you')
    .replace(/\bher\b/gi, 'your');
}

const MONTH = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const SPELL = Object.fromEntries('Pune Mumbai Delhi Bangalore Bengaluru Hyderabad Chennai Kolkata India Google Microsoft LinkedIn GitHub AWS AI ML MLOps LLM LLMs Kubernetes NMIET IIT NIT'.split(' ').map((w) => [w.toLowerCase(), w]));
const up = (w: string): string => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
function polish(t: string): string {
  const s = t.trim().replace(/^[\s,:;-]+/, '').replace(/[\s,:;-]+$/, '')
    .replace(new RegExp(`(\\d(?:st|nd|rd|th)? (?:of )?)${MONTH}\\b`, 'gi'), (_, a: string, b: string) => a + up(b))
    .replace(new RegExp(`\\b((?:in|on|by|from|until|till|before|after|this|next|early|late|mid) )${MONTH}\\b`, 'gi'), (_, a: string, b: string) => a + up(b))
    .replace(new RegExp(`\\b${MONTH}(?= \\d)`, 'gi'), (b) => up(b))
    .replace(/\b(mon|tues|wednes|thurs|fri|satur|sun)day\b/gi, (d) => up(d))
    .replace(/(?<![\w@./-])[a-z]+(?![\w@/-]|\.\w)/g, (w) => SPELL[w] ?? w).replace(/\bi\b(?!\.)/g, 'I').replace(/(^|[.!?] )(\p{Ll})/gu, (_, a: string, b: string) => a + b.toUpperCase());
  if (!s || /[.!?)"]$/.test(s)) return s;
  return s + (/^(are|is|do|does|did|can|could|would|will|have|has|when|what|how|why|where|who|which)\b/i.test(s) ? '?' : '.');
}

// Just the message, in words Neha could read. Empty if they only said "write an email" and not what about.
export function letterBody(text: string): string {
  let t = tidy(text).replace(/^(?:hi+|hey+|hello|dear)[ ,!.]+(?:neha(?: sharma)?|ma'?am|miss|there|nyx)?\b[\s,!.]*/i, '');
  const before = t;
  const polite = /^(?:(?:hey|hi|ok|okay|so|nyx|please|pls|plz)\b[\s,!.]*)*(?:can|could|will|would) (?:you|u)\b/i.test(t);
  t = t.replace(/^(?:(?:ok|okay|so|nyx|please|pls|plz|kindly|can you|could you|will you|would you|can u|could u|i want you to|i'd like you to|i need you to|help me(?: to)?|just)\b[\s,!.]*)+/i, '');
  if (polite) t = t.replace(/\s*\?+$/, ''); // "could you tell her we're hiring?" isn't a question for Neha
  if (/^(?:write|say|draft|make|send|tell her|tell neha) (?:something|anything|whatever|it|one)\b(?: (?:nice|good|cool|formal|short|sweet|funny|for me|to her|to neha))*[.!]*$/i.test(t)) return '';
  if (new RegExp(`^(?:i|we) (?:(?:just )?want|would like|need|'d like) to (?:message|text|e-?mail|mail|write to|contact|dm|write) ${HER}\\W*$|^i'd like to (?:message|text|e-?mail|mail|write to|contact|dm|write) ${HER}\\W*$`, 'i').test(t)) return ''; // and what about?
  const letter = new RegExp(`^(?:draft|write|compose|make|create|prepare|send|type|generate|give me|leave|drop|shoot|pass on|forward|i (?:need|want|would like)|i'd like)\\b\\s*(?:(?:me|out|up|down|${HER})\\s+)*(?:(?:a|an|the|my|this|some)\\s+)?(?:[a-z]+\\s+){0,2}?(?:letter|e-?mail|mail|message|msg|note|invite|invitation|text|draft|request|dm)\\b(?:\\s+(?:letter|e-?mail|mail|message|note)\\b)?(?!\\s+${HER}\\b)\\s*(?:(?:for|to) ${HER}\\b)?[\\s,:;.-]*`, 'i');
  const straight = new RegExp(`^(?:(?:write|send|speak|talk|reach out) to ${HER}\\b|(?:send|forward|pass|give) (?:this|that|it|the following)(?: on)? to ${HER}\\b)[\\s,:-]*`, 'i');
  const asked = letter.test(t) || straight.test(t);
  t = t.replace(letter, '').replace(straight, '').replace(/^(?:and|that|where i|in which i|so that i)\s+/i, '');
  if (!t) return '';
  const r = t.replace(/^to\s+(?=[a-z])/i, '');
  const says = (pattern: string) => r.match(new RegExp(`^${pattern}$`, 'i'));
  let m: RegExpMatchArray | null;
  if ((m = says(`(?:ask(?:ing)?|check(?:ing)?|find(?:ing)? out|see(?:ing)?|enquir(?:e|ing)|inquir(?:e|ing))\\b\\s*(?:(?:with )?${HER}\\b)?\\s*(if|whether|when|what|how|why|where|which|who|about|for)\\b (.+)`)))
    return polish(`I wanted to ask ${/about|for/i.test(m[1]!) ? 'you ' : ''}${m[1]!.toLowerCase()} ${toYou(m[2]!)}`);
  if ((m = says(`ask(?:ing)? ${HER} to (.+)`))) return polish(`I'd like to ask you to ${toYou(m[1]!)}`);
  if ((m = says(`remind(?:ing)? ${HER} (.+)`))) return polish(`A quick reminder ${toYou(m[1]!)}`);
  if ((m = says(`(?:tell(?:ing)?|inform(?:ing)?|let(?:ting)?) ${HER}\\s+(?:know\\s+)?(that |about )?(.+)`)))
    return polish(m[1] ? `I wanted to tell you ${m[1].toLowerCase()}${toYou(m[2]!)}` : toYou(m[2]!));
  if ((m = says(`invit(?:e|ing) ${HER}\\b\\s*(.*)`))) return polish(`I'd like to invite you ${toYou(m[1]!)}`);
  if ((m = says(`say(?:ing)? (.+?)(?: to ${HER})?`))) return polish(toYou(m[1]!));
  if ((m = says(`(?:forward|send|share|give|show|pass(?: on)?) (?:${HER} )?((?:my|our) .+?)(?: (?:to|with) ${HER})?`))) return polish(`I'd like to share ${toYou(m[1]!)} with you`);
  if ((m = says(`(thank|congratulate|hire|meet|interview|offer|request|feature|nominate|recommend|sponsor|work with|collaborate with|talk to|talk with|speak to|speak with|connect with) ${HER}\\b\\s*(.*)`)))
    return polish(`I'd like to ${m[1]!.toLowerCase()} you ${toYou(m[2]!)}`);
  if (asked && (m = t.match(/^(?:about|regarding|on|for) (.+)$/i))) return polish(`I'm writing about ${toYou(m[1]!)}`);
  if (asked && /^to\s/i.test(t)) return polish(`I'd like to ${toYou(r)}`);
  const plain = asked ? t : before; // a normal message stays the way they wrote it
  return polish(/\b(she|her|neha)\b/i.test(plain) && !/\byou(rs?|'\w+)?\b/i.test(plain) ? toYou(plain) : plain);
}

// A job ad says "send your résumé and a cover letter" too, but that is for the person applying.
export const isLetterRequest = (text: string): boolean => {
  if (text.length > 250 || /\bcover letter\b/i.test(text)) return false;
  const t = tidy(text);
  return t.split(' ').length > 4 && letterBody(t) !== '' && /\b(draft|write|compose|send|prepare)\b(?! (us|your)\b).*\b(letter|e-?mail|mail|message|note|invite|invitation)\b|^(?:please |pls |can you |could you )?(ask|tell|invite|message|email|write to) (her|neha)\b/i.test(t);
};

// ---------- the letter ----------
const OPENING: Record<string, { say: string; unless: RegExp }> = {
  'Hiring an intern': { say: "I'm writing about an internship.", unless: /\b(intern\w*|hir(e|ing)|role|job|position|opening)\b/i },
  'Research collab': { say: "I'm writing about a research collaboration.", unless: /\b(research|collab\w*|paper|study)\b/i },
  'Speaking invite': { say: "I'd like to invite you to speak.", unless: /\b(invit\w*|speak\w*|talk|session|keynote|workshop)\b/i },
};
const SUBJECT: Record<string, string> = { 'Hiring an intern': 'Internship', 'Research collab': 'Research collaboration', 'Speaking invite': 'Speaking invite', 'Just saying hi': 'Hi' };

// `neat`: the message after neat.ts has tidied it up. Without it, the letter uses their own words.
export function letter(reason: string, name: string, org: string, messages: string[], neat = ''): { subject: string; text: string } {
  const body = neat || messages.map(letterBody).filter(Boolean).join('\n\n'), opening = neat ? undefined : OPENING[reason];
  return {
    subject: `${SUBJECT[reason] ?? 'A message'}${name ? ` from ${name}` : ' from your website'}`,
    text: `Hi Neha,\n\n${opening && !opening.unless.test(body) ? `${opening.say} ` : ''}${body}\n\nBest,\n${name || '[your name]'}${org ? `\n${org}` : ''}`,
  };
}

export const addTo = (text: string, more: string, write = letterBody): string => {
  const body = write(more), at = text.lastIndexOf('\n\nBest,');
  return !body ? text : at < 0 ? `${text}\n\n${body}` : `${text.slice(0, at)}\n\n${body}${text.slice(at)}`;
};
