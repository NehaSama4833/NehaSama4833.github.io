// Turns a clumsy message into an email you'd be happy to send. No AI, only rules, so it can't make anything up:
// it fixes typing shortcuts and spelling, cuts run-on lines into sentences, asks nicely, and adds one closing question at most.
// Numbers, names, links and addresses are never touched. Whoever writes it sees the result and can go back to their own words.
import { letterBody, readName } from './letter.ts';

const pairs = (text: string): Map<string, string> => new Map(text.trim().split(/\s*\n\s*/).flatMap((line) => { const [to, from] = line.split(' < '); return from!.split(' ').map((w) => [w, to!] as [string, string]); }));
// ---------- words ----------
const SHORT = pairs(`
  you < u yu yew
  are < r
  why < y
  please < pls plz plss plzz pleas plis plese
  thanks < thx thnx thanx tnx
  thank you < ty
  thank you so much < tysm tyvm
  message < msg mssg
  have < hv hav hve
  would < wud wuld
  could < cud
  should < shud
  want < wnt
  want to < wanna
  will < wil wll
  going to < gonna
  have to < gotta
  give me < gimme
  let me < lemme
  I don't know < idk dunno
  tomorrow < tmrw tmr tmrow tommorow tommorrow tomorow tomoro
  today < tdy
  next < nxt
  year < yr
  years < yrs
  month < mnth
  months < mnths
  week < wk
  weeks < wks
  hour < hr
  hours < hrs
  minutes < mins
  before < b4
  great < gr8 grt
  and < n nd adn
  with < wid wth
  because < bc bcz bcoz cuz coz becuase becoz
  about < abt
  people < ppl
  college < clg collg colege
  university < uni univ
  semester < sem
  something < smth sth smthg
  someone < sm1 some1
  sorry < sry
  but < bt
  that < dat taht tht
  this < dis ths
  the < da teh d
  what < wat wht
  when < whn wen
  how < hw
  where < whr
  from < frm
  can < cn
  program < prog
  required < req reqd
  experience < exp
  as soon as possible < asap
  collaborate < collab colab colaborate collabrate
  their < thier
  which < wich
  until < untill
  a lot < alot
  definitely < definately
  separate < seperate
  address < adress adres
  friend < freind
  worse < worser
  sponsored < sponserd sponserred
  Python < pyhton pythn
  Kubernetes < kuberntes kubernets kubernetees
  I'm < im i'm
  I've < ive i've
  I'd < i'd
  I'll < i'll
  don't < dont dnt
  doesn't < doesnt
  didn't < didnt
  can't < cant
  won't < wont
  isn't < isnt
  aren't < arent
  wasn't < wasnt
  weren't < werent
  hasn't < hasnt
  haven't < havent hvnt
  wouldn't < wouldnt
  couldn't < couldnt
  shouldn't < shouldnt
  that's < thats
  what's < whats
  there's < theres
  you're < youre
  you've < youve
  they're < theyre
  we've < weve
`);
// words worth spelling right here. A longer word that is one or two letters off becomes one of these.
const KNOWN = 'interested interesting opportunity opportunities internship internships experience experienced available availability conference conferences workshop workshops research researcher collaborate collaborating collaboration collaborator stipend schedule scheduled hackathon hackathons engineering engineer university professional professor recommend recommendation successful sponsor sponsorship certificate certificates position positions requirement requirements department participants organizing organising organizer organiser community together knowledge company startup meeting students student speaker speakers project projects wednesday february application applications appreciate discussion presentation presenting feedback'.split(' ');
const PROPER = Object.fromEntries('Pune Mumbai Delhi Bangalore Bengaluru Hyderabad Chennai Kolkata Noida Gurgaon Ahmedabad Berlin London India Google Microsoft Amazon Flipkart Zomato Swiggy Infosys TCS Razorpay Firefox Chrome Linux Discord Slack Sarthi LinkedIn GitHub Telegram WhatsApp AWS GCP AI ML MLOps LLM LLMs GPU GPUs API APIs RAG PhD NMIET MIT IIT NIT COEP IISc SPPU AWKUM DevConf DevFest GSoC GDG GDGoC GDSC VJTI VIT IFC SDE CTC HR IST PR CV UI UX Python PyTorch Kubernetes Docker Terraform Nyx Neha'.split(' ').map((w) => [w.toLowerCase(), w]));
const CITY = 'Mumbai|Delhi|Bangalore|Bengaluru|Hyderabad|Chennai|Kolkata|Noida|Gurgaon|Ahmedabad|Berlin|London';

function apart(a: string, b: string): number { // how many letters are different, missing, extra or swapped
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i]![j] = Math.min(d[i]![j]!, d[i - 2]![j - 2]! + 1);
  }
  return d[a.length]![b.length]!;
}
function spell(word: string): string {
  if (word.length < 7 || KNOWN.includes(word) || PROPER[word]) return word;
  const [best, off] = KNOWN.filter((k) => !k.startsWith(word) && !word.startsWith(k) && k[0] === word[0]).map((k) => [k, apart(word, k)] as const).sort((a, b) => a[1] - b[1])[0] ?? ['', 9];
  return off <= (best.length > 9 ? 2 : 1) ? best : word;
}

const KEEP = /(https?:\/\/\S+|\S+@\S+\.\w+|(?<!\w)@\w+|\b[\w-]+\.(?:py|js|ts|md|com|in|org|io|dev)\b)/i; // links, addresses, handles, file names
const outside = (text: string, change: (t: string) => string): string => text.split(KEEP).map((part, i) => (i % 2 ? part : change(part))).join('');

function words(text: string): string {
  const quoting = /\b(?:typos?|spell\w*|misspell\w*)\b/i.test(text); // someone who reports a typo needs that typo
  const letters = text.replace(/[^\p{L}]/gu, ''), shouting = letters.length > 12 && letters === letters.toUpperCase() && /[A-Z]/.test(letters);
  return outside(text.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, ' ').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"'), (part) => (shouting ? part.toLowerCase() : part)
    .replace(/([.?!,])(?:\s*\1)+/g, '$1').replace(/\?[!?\s]*\?|!\?|\?!/g, '?').replace(/([a-z])\1{2,}/gi, '$1')
    .replace(/\s+(?:l+o+l+|lmf?ao+|(?:ha){2,}h?|(?:he){2,}|xd)\b[\s,.!]*/gi, '. ') // a laugh ends a sentence
    .replace(/(?<=\d)(?=(?:yrs?|hrs?|mins?|mnths?|wks?)\b)/gi, ' ')
    .replace(/\bi m\b/gi, "I'm")
    .replace(/\bur\b(?=\s+(?:free|available|interested|coming|the|an?|so|really|very|open|looking|working|speaking|doing|going|good|great|amazing|welcome|not)\b)/gi, "you're").replace(/\bur\b/gi, 'your')
    .replace(/\bid (?=(?:like|love|be|prefer)\b)/gi, "I'd ").replace(/\bill (?=(?:be|send|share|call|wait|pay|come|let|give)\b)/gi, "I'll ")
    .replace(/\bits(?=\s+(?:an?|the|for|at|on|in|about|not|going|been|paid|unpaid|remote|online|offline|free|so|really|very|only|just|exactly|ok|great|open source|mit|apache|my|our|your|his|part|called|broken|working|urgent|\w+ from|\d))/gi, "it's")
    .replace(/(?<![\w'-])[a-z][a-z0-9']*(?![\w-])/gi, (w) => { const low = w.toLowerCase(), to = SHORT.get(low); return to && !(low === 'd' || low === 'y' || low === 'n' || low === 'r' ? w !== low : false) ? to : /^[a-z]+$/.test(w) ? PROPER[w] ?? (quoting ? w : spell(w)) : w; })
    // words that only fill the air, and "sir" or "ma'am", because the email already starts with your name
    .replace(/(?<!\b(?:our|the|a|my|your|and|to|from|with)\s)\b(?:bro|bruh|dude|yaar|bhai|sis|mam|maam|ma'am|madam|sir|um+|uh+|hmm+|btw|tbh|ngl|fyi|basically|literally)\b[\s,]*/gi, ''))
    // hellos only at the very start of the message, never right after a link ("... https://form so i can plan")
    .replace(/^(?:lol|lmao|(?:ha){2,}h?)\b[\s,.!]*/i, '').replace(/^[\s,.!]*(?:(?:hi+|hey+|hello+|yo|dear|ok(?:ay)?|so|well|yeah|yea|anyways?)\b[\s,.!]*)+(?=\S)/i, '')
    .replace(/^(?:nyx|neha)\b(?!'| (?:is|has|was)\b)[\s,!.]*(?=\S)/i, '').replace(/^(?:so|and|also|but)\s+(?=\S)/i, '').replace(/\s+([.,?!])/g, '$1').replace(/\s+/g, ' ').trim();
}

// ---------- sentences ----------
const START = String.raw`(?:please\b|let me know|can (?:you|we|i|join|come|start)\b|could (?:you|we)\b|would you\b|will you\b|are you\b|do you\b|is (?:it|that|this) (?:ok|fine|possible|true)|how (?:to|do|did|does|can|are|was)\b|which one\b|one is\b|looking for\b|not interested\b|if (?:you're |you are )?interested(?=,? \w)|we (?:are|have|will|need|want|can|cannot|can't|don't|would)\b|we're\b|we'll\b|we'd\b|we've\b|i (?:am|have|will|need|want|don't|would|think|can|can't|cannot|never|already|didn't|got|saw|read|tried|sent|was|had)\b|i'm\b|i'd\b|i'll\b|i've\b|it is\b|it's\b|it (?:crashes|fails|will|has|was|starts|works|says|shows|gives|looks)\b|(?:the )?(?:audience|event|session|role|team|company) (?:is|are|will)\b|there (?:is|are)\b|there's\b|you (?:can|will|would|get|want|said|told|mentioned|asked)\b|(?:call|email|text|contact) me\b|want(?:ed)? to\b|just (?:want(?:ed)?|need)\b|need (?:help|someone|an?|your)\b|will (?:give|pay|cover|provide|share|send|tell|let|update)\b|don't (?:need|have|share|want)\b|thank you\b|thanks\b|(?:the )?(?:topic|deadline|stipend|venue|budget|salary|ctc|pay|duration)(?: is)?:? (?:\d|[a-z])|no (?:stipend|fees?|prior|experience)\b)`;
// after these words a clause is still going on: "if we are", "because it's", "I think you can"
const OPEN = /(?:^|\s)(?:&|if|whether|that|because|when|while|where|what|who|whom|which|how|why|as|since|although|though|until|before|after|than|think|know|knows|hope|say|said|sure|guess|believe|feel|glad|and|or|but|so|to|ask|asking|wondering|wonder|see|me|you|we|i|i'm|we're|just|only|also|then|not|don't|didn't|please|a|an|the|for|of|in|on|at|with|by|really|have|having|had|could|can|would|will|no|our|my|your|is|are|was|were|it's|gsoc|its),?$/i;

const LABEL = /^(?:the )?(?:topic|deadline|stipend|venue|budget|salary|ctc|pay|duration|date|location|timing|mode)\b/i;

function cut(text: string): string[] {
  const out: string[] = [];
  for (const line of text.split(/(?<=[.?!])\s+(?=\S)|\n+/)) {
    let from = 0, waiting = /^if\b/i.test(line); // "if you are free can we meet": the first half waits for the second
    const tail = /[.?!]$/.exec(line)?.[0] ?? '';
    for (const m of line.matchAll(new RegExp(String.raw`(,\s*|\s+)((?:and |but |also |plus |so |then )*)(?=${START})`, 'gi'))) {
      const left = line.slice(from, m.index), size = left.split(/\s+/).length;
      if (size < (LABEL.test(left) || /^(?:it's|that's|i'm|we're)\b/i.test(left) ? 2 : 3) || OPEN.test(left) || KEEP.test(line.slice(m.index + 1).split(' ')[0]!)) continue;
      if (waiting) { waiting = false; continue; }
      if (/^(?:and |so )?$/i.test(m[2]!) && /^(?:want|wanted) to\b/i.test(line.slice(m.index + m[0].length)) && /^and /i.test(m[2]!)) continue; // "we are hosting a fest and want to"
      if (/^(?:but|so) /i.test(m[2]!)) continue; // "I don't have a budget but please consider", "fill this in so I can plan": those belong together
      out.push(left.replace(/,$/, ''));
      from = m.index + m[1]!.length + (/^(?:and |also |plus |so |then )*/i.exec(m[2]!)?.[0].length ?? 0);
    }
    out.push(line.slice(from).replace(/[.?!,]+$/, '') + (from && tail === '?' && !/^(?:(?:can|could|would|will|are|do|is|how|if|when|what|which|you want|you have|you need)\b|.* ok$)/i.test(line.slice(from).replace(/\?$/, '')) ? '' : tail));
  }
  return out.map((s) => s.trim()).filter((s) => /[\p{L}\d]/u.test(s));
}

// ---------- tone ----------
const ASK = /^(?:are|is|do|does|did|can|could|would|will|have|has|when|what|what's|how|why|where|who|which)\b/i;
const VERB = /\b(?:is|are|am|was|were|be|been|have|has|had|will|would|can|could|should|do|does|did|want|need|like|love|loved|think|get|give|made|make|know|said|read|saw|starts?|crashes|fails|works?|registered|replied|asked?|wanted|shutting|looking|hiring|join|need(?:s|ed))\b|'(?:re|m|s|ll|ve|d)\b|n't\b/i;
const low = (s: string): string => (/^(?:I\b|I'|[A-Z]{2}|[A-Z][a-z]+[A-Z])/.test(s) || PROPER[s.split(/\W/)[0]!.toLowerCase()] ? s : s.charAt(0).toLowerCase() + s.slice(1));
const cap = (s: string): string => s.replace(/^(["'(]?)(\p{Ll})/u, (_, a: string, b: string) => a + b.toUpperCase());

// "we need intern", "there is typo": one of something needs an "a"
const THING = 'intern|internship|startup|error|typo|idea|question|problem|issue|bug|judge|speaker|mentor|volunteer|engineer|developer|opening|opportunity|website|meeting|workshop|event|podcast|podcast episode|guest lecture|recruiter|student|founder|teacher|professor|researcher|freelancer|designer';
const ONE = new RegExp(String.raw`\b(need|needs|looking for|for|are|am|is|have|has|got|found|hiring|want)\s+((?:(?!(?:an?|the|my|our|your|his|their|any|no|some|every|each|one|two|both|not|this|that|these|more|also|just|still|now|all|you|we|i|he|she|it|they|me|us|him|as|to|for|of|in|on|at|with|and|or|from|about|by|who|what|your|going|working|hiring|looking|there|here|help|\d+)\b)[\w/-]+\s+){0,2}(?:${THING}))\b(?!s| (?:role|position|program|projects?|applications?|students|interns)\b)`, 'gi');

const an = (word: string): string => (/^(?:[aeiou]|(?:[FHLMNRSX][A-Z]|MLOps))/.test(word.charAt(0).match(/[AEIOU]/) ? word.toLowerCase() : word) ? 'an' : 'a'); // an intern, an SDE, a judge

function nicer(raw: string, team: boolean, asked: { yet: boolean }): string {
  const end = /[.?!]$/.exec(raw)?.[0] ?? '';
  let s = raw.replace(/[.?!]+$/, '').trim();
  const Me = team ? 'We' : 'I', Am = team ? "We're" : "I'm";
  const request = (what: string): string => { const first = !asked.yet; asked.yet = true; return first ? `Could you ${what}?` : `Please ${what}.`; };
  // small grammar
  s = s.replace(/\bas (?=(?:speaker|judge|mentor|guest|volunteer|panelist|chief guest)\b)/gi, 'as a ')
    .replace(ONE, (_, verb: string, thing: string) => `${verb} ${an(thing)} ${thing}`).replace(/\b(in|about) (?=internship\b)/gi, '$1 an ').replace(/\b(a|A) (?=[aeiou])(?!un|us|eu|one)/g, '$1n ').replace(/\b(today|tomorrow|\w+day),? same time\b/gi, '$1 at the same time').replace(/\bas (?=intern\b)/gi, 'as an ').replace(/\bopening for (?=(?!an?\b|the\b|our\b)[\w ]*(?:intern|engineer|developer)$)/i, 'opening for a ')
    .replace(/\b(ask|asking|wondering)(?: you)?,? (?=(?:are|were|can|could|will|would) you\b)/gi, '$1 if ').replace(/\bif (are|were|can|could|will|would) you\b/gi, 'if you $1').replace(/\b(ask|asking|wondering),? do you\b/gi, '$1 if you')
    .replace(/\bhave few\b/gi, 'have a few').replace(/\bif interested$/i, "if you're interested").replace(/\bok\b/g, 'OK')
    .replace(/(?<!\b(?:for|in|of|about|within|after|before|takes?|lasts?|every|is|are|was|only|just|over|than|a|the|next|past|last|first|and|to|have|has|least|most|around|under|by|or)) (?=\d+ (?:months|weeks|days|hours|minutes)\b)(?<=[a-z] )/gi, ', ').replace(/(?<=\b(?:months|weeks|hours|month|week)) (?=\d+k\b)/gi, ', ').replace(new RegExp(`(?<!\\b(?:in|at|from|to|near|of|for|around|and|MIT|IIT|NIT|Google))(,?) (?=(?:${CITY})\\b)`, 'g'), (_, c: string) => (c ? ', ' : ', in ')).replace(/, in (?=\w+,)/g, ', ')
    .replace(/\b(am|is) (?=(?:1st|2nd|3rd|4th|first|second|third|fourth|final) year\b)/gi, '$1 a ').replace(/\bdoing (?=PhD\b)/gi, 'doing a ').replace(/\b(get|give|receive|provide|deliver) (?=(?:certificate|guest lecture|talk|chance|session)\b)/gi, '$1 a ')
    .replace(/\bfor (?=(?!an?\b|the\b|our\b|my\b|your\b|this\b|that\b)(?:[\w-]+ ){1,3}(?:role|position)\b)/gi, 'for the ').replace(/\bfill (?=(?:this|the|our)\b)/gi, 'fill in ')
    .replace(/\bhave (?:a )?doubts? (?:in|about|on|regarding)\b/gi, 'have a question about').replace(/(question about [\w-]+) (?=(?:why|how|what|when|where)\b)/i, '$1: ')
    .replace(/(?<!\b(?:about|around|of|for|with|have|are|over|to|than|from|and|the|at|expect|expecting)),? (?=\d+\+? (?:people|students|seats|attendees|participants)\b)/gi, ', ').replace(/(?<!,) (?=not more$)/i, ', ')
    .replace(/^(I'm|I am|my name is|this is) ([a-z]+(?: [a-z]+)?)(?= (?:from|at|and|here)\b|,|$)/, (all, a: string, b: string) => { const who = /ing\b|^(?:free|sorry|sick|happy|new|good|fine|available|busy|late|sure|glad|back|done|here|fun|great|awesome|cool)\b/.test(b) ? null : readName(b); return who ? `${a} ${who.name}` : all; })
  s = s.replace(/^(?:also|and|so|then|plus)\b[\s,]+(?=\S)/i, '');
  let m: RegExpMatchArray | null;
  if (/(?<!\b(?:is|are|was|be|not|n't|look|looks|seem|seems|sound|sounds|all|the|get|got|it|that|feel|feels)) right$/i.test(s) && VERB.test(s)) return `${s.replace(/,? right$/i, '')}, right?`;
  if ((m = s.match(/^(?!is\b|are\b)(.+?),? ok$/i)) && end === '?') return `${m[1]}. Is that OK?`;
  if ((m = s.match(/^you (want|have|need|like)\b(.*)$/i)) && end === '?') return `Do you ${m[1]!.toLowerCase()}${m[2]}?`;
  if ((m = s.match(/^((?:an? )?(?:[\w-]+ ){0,2}([\w-]+)) needed$/i)) && !/^no\b/i.test(s)) return `${Me} need ${/^an? /i.test(m[1]!) || /s$/.test(m[2]!) ? '' : `${an(m[1]!)} `}${low(m[1]!)}.`;
  if ((m = s.match(/^start(?:s|ing)?(?: date)?(?: is| on| from)? (\d.*)$/i))) return `The start date is ${m[1]}.`;
  if ((m = s.match(/^(would (?:love|like)|(?:happy|glad)(?= to\b))\b(.*)$/i)) && end !== '?') return `${/^would/i.test(m[1]!) ? `${Me} ` : `${Am} `}${m[1]!.toLowerCase()}${m[2]}.`;
  if ((m = s.match(/^if (?:you're |you are )?interested,? (?:then )?(?:please )?(.+)$/i))) { const rest = nicer(m[1]!, team, asked); return `If you're interested, ${low(rest)}`; }
  if ((m = s.match(/^(if .+?),? (?:can|could|will|would) (you|we) (.+)$/i))) { asked.yet = true; return `${m[1]}, could ${m[2]} ${m[3]}?`; }
  if ((m = s.match(/^can (join|come|start)\b(.*)$/i))) { asked.yet = true; return `Could you ${m[1]!.toLowerCase()}${m[2]}?`; }
  if ((m = s.match(/^invite (for|to) (.+)$/i))) return `I'd like to invite you ${m[1]!.toLowerCase()} ${m[2]}.`;
  if ((m = s.match(/^not (interested|available|sure|able)\b(.*)$/i))) return `${Am} not ${m[1]!.toLowerCase()}${m[2]}.`;
  if ((m = s.match(/^(just )?want (?!to\b)(.+)$/i))) return m[1] ? `${Me} just want ${m[2]}.` : `${Me}'d like ${m[2]}.`;
  if ((m = s.match(/^(audience|event|session|role|team|topic|deadline|venue|budget|stipend) (is|are|will)\b(.+)$/i))) return `The ${m[1]!.toLowerCase()} ${m[2]}${m[3]}.`;
  if ((m = s.match(/^(?:please )?let me know\b(.*)$/i))) return `Please let me know${m[1]}.`;
  if ((m = s.match(/^(?:please )?(?:give )?(?:a )?(?:reply|respond|get back|answer)(?: to)?(?: me)?(?: back)?,? ?(?:fast|quick(?:ly)?|soon|asap|as soon as (?:possible|you can)|now|urgent(?:ly)?)?$/i))) { const yet = asked.yet; asked.yet = true; return yet ? 'Please reply as soon as you can.' : 'Could you reply as soon as you can?'; }
  if ((m = s.match(/^(?:please )?(?:don't|do not) (?!need|have|want|know|think)(.+)$/i))) return `Please don't ${m[1]}.`;
  if ((m = s.match(/^(?:please )?(send|share|give|tell|call|text|come|join|check|review|look|visit|contact|ping|dm|fill|fix|confirm|introduce|help|guide|explain|mentor|email|mail|message|remove|add|update|delete|forward|consider|suggest|accept|apply)\b(.*)$/i))) return request(m[1]!.toLowerCase() + (m[2]!.trim() ? m[2] : /^(?:fix|check|review|explain|confirm|share|send|fill)$/i.test(m[1]!) ? ' it' : /^(?:help|guide|mentor|call|text|contact|ping|dm|email|mail|message|tell)$/i.test(m[1]!) ? ' me' : ''));
  if ((m = s.match(/^please (.+)$/i)) && !ASK.test(m[1]!)) return request(low(m[1]!));
  if ((m = s.match(/^(?:can|could|will|would) (?:you|we)(?: please| kindly)?\b (.+)$/i))) { asked.yet = true; const we = /^\w+ we\b/i.test(s), would = /^(?:will|would)/i.test(s); return `${would ? 'Would' : 'Could'} ${we ? 'we' : 'you'} ${m[1]!.replace(/ please$/i, '')}?`; }
  if ((m = s.match(/^(i|we) want you to (.+)$/i))) return `${/^we$/i.test(m[1]!) ? "We'd" : "I'd"} like you to ${m[2]}.`;
  if ((m = s.match(/^(i|we) want (.+)$/i))) return `${/^we$/i.test(m[1]!) ? "We'd" : "I'd"} like ${m[2]}.`;
  if ((m = s.match(/^want to (.+)$/i))) return `${end === '?' ? 'Do you want to' : `${team ? "We'd" : "I'd"} like to`} ${m[1]}${end === '?' ? '?' : '.'}`;
  if ((m = s.match(/^(?:you )?(free|available|interested|open to|up for)\b(.*)$/i))) return `Are you ${m[1]!.toLowerCase()}${m[2]}?`;
  if ((m = s.match(/^(just |really )?(wanted to|loved|liked|enjoyed|saw|heard|found|came across|read|met|have a|need|don't need|don't have|don't want|have|would love|would like|got|used|tried)\b(.*)$/i)) && !ASK.test(m[1] ? '' : s.replace(/^have.*/i, ''))) return `${/^(?:need|don't|have|would)/i.test(m[2]!) ? Me : 'I'} ${(m[1] ?? '').toLowerCase()}${m[2]!.toLowerCase()}${m[3]}.`;
  if ((m = s.match(/^(looking for|hiring|organi[sz]ing|hosting|planning|conducting|building|working on|running|writing|trying to|reaching out)\b(.*)$/i))) return `${Am} ${m[1]!.toLowerCase()}${m[2]}.`;
  if ((m = s.match(/^(will|can't|cannot|won't) (.+)$/i))) return `${Me} ${m[1]!.toLowerCase()} ${m[2]}.`;
  if ((m = s.match(/^(?:the )?(topic|deadline|stipend|venue|budget|salary|ctc|pay|duration|date|location|timing|mode)(?: is| =|:)? (?!of\b|for\b)(.+)$/i)) && !/\b(?:is|are|will)\b/i.test(m[2]!)) return `The ${m[1]!.toLowerCase().replace('ctc', 'CTC')} is ${m[2]}.`;
  if ((m = s.match(/^how to (.+)$/i))) return `How do I ${m[1]}?`;
  if (/^(?:thanks|thank you)\b/i.test(s)) return `${s}${end === '!' ? '!' : '.'}`;
  if (ASK.test(s) && !/^(?:have|will)\b/i.test(s)) return `${s}?`;
  return `${s}${end || '.'}`;
}

// ---------- the email ----------
const FIRST: Record<string, [say: string, unless: RegExp, label: string, last: string]> = {
  'Hiring an intern': ["I'm writing about an internship.", /\b(intern\w*|hir(?:e|ing)|role|job|position|openings?|recruiter)\b.*[.?!].*\b(?:is|are|am|'re|'m|have|like)\b|\b(?:is|are|am|have|'re|'m|'d|need|want)\b.*\b(intern\w*|hir(?:e|ing)|role|job|position|openings?)\b|\b(?:work(?:ing)? with us|join (?:us|our)|our team)\b/i, "Here's the role: ", 'Would you be interested?'],
  'Research collab': ["I'm writing about a research collaboration.", /\b(research|collab\w*|paper|study|project|benchmarks?|thesis)\b/i, "Here's the idea: ", 'Would you like to work on it together?'],
  'Speaking invite': ["I'd like to invite you to speak.", /\b(invit\w*|speak\w*|talk|session|keynote|workshop|panel|event|\w*fest|hackathon|judge|lecture)\b/i, 'Here are the details: ', 'Would you be up for it?'],
};
const english = (t: string): boolean => { if ((t.match(/\b(?:kya|hai|hain|ho|hum|aap|ke|ki|ka|mein|nahi|karo|liye|kal|kar|aur|bhi|toh|raha|rahi|sakte|sakti|chahiye|mujhe|tum)\b/gi) ?? []).length > 1) return false; const w = t.toLowerCase().match(/[\p{L}\p{M}']+/gu) ?? []; return w.length < 4 || w.filter((x) => /^(?:the|a|an|i|you|u|we|is|are|r|to|for|of|in|on|at|and|n|my|your|ur|me|it|its|it's|can|could|do|does|not|no|with|about|please|pls|this|that|have|hv|be|will|if|was|she|her|from|need|want|like|by|how|what|months?|years?|intern\w*|remote|python|open|call|reply|fast|write|email)$/.test(x)).length / w.length > 0.1; };
const clean = (t: string): boolean => t.split(/(?<=[.?!])\s+/).every((s) => /^["'(]?[\p{Lu}\d]/u.test(s) && /[.?!)"]$/.test(s) && s.split(' ').length < 36);

const named = (t: string): string => t.replace(/(?<![\w@./-])[a-z]+(?![\w@/-]|\.\w)/g, (w) => PROPER[w] ?? w);

export function neat(messages: string[], reason: string): string {
  const parts: string[] = [], opening = FIRST[reason], asked = { yet: false };
  const team = /\bwe\b/i.test(messages.join(' '));
  const bits: string[] = []; // "6 months", "remote": no sentence of their own, so they share one, where the first of them stood
  let spot = 0;
  for (const message of messages) {
    const own = letterBody(message);
    if (!own) continue;
    if (!english(message) || message.length > 700 || /\n\s*[-\u2022*]/.test(message)) { // another language, a whole job ad or a list: hands off
      parts.push(own); continue; }
    const fixed = words(message.replace(/\s*\n+\s*/g, '. '));
    if (clean(message.trim().replace(/^(?:hi|hey|hello|dear)[ ,!]+neha\b[\s,!.]*/i, '')) && words(own) === own) { parts.push(own); if (own.includes('?')) asked.yet = true; continue; }
    let body = letterBody(fixed) || own;
    if (!/[.?!]$/.test(fixed)) body = body.replace(/[.?!]$/, ''); // whether the last sentence is a question is up to that sentence
    for (const s of cut(body)) {
      const bare = !VERB.test(s) && !/^(?:please|if|thanks|thank|sorry|free|interested|available|looking|hosting|topic|deadline|stipend|venue|budget|salary|ctc|pay|duration|start(?:s|ing)?|invite|send|share|give|tell|call|text|come|join|check|review|ping|fill|fix|help|guide|reply|respond|email|message|apply|remove|add|confirm|accept)\b/i.test(s) && !s.endsWith('?');
      if (bare && opening && !bits.length) spot = parts.length;
      if (bare && opening) bits.push(named(s.replace(/[.?!]+$/, '').replace(/^(?:the )?(?:role|position|event|details?|idea)\s*[:=-]\s*/i, '')));
      else parts.push(cap(named(nicer(s, team, asked))));
    }
  }
  if (!parts.length && !bits.length) return '';
  if (opening && bits.length) parts.splice(spot, 0, `${opening[2]}${bits.map((b, i) => (i ? low(b) : b)).join(', ')}.`);
  if (opening && !opening[1].test(parts.join(' ').replace(opening[2], ''))) parts.unshift(opening[0]);
  const text = parts.join(' ');
  const wants = asked.yet || /\?|let me know|interested|\bapply\b|\bto ask\b|\b(?:sorry|cancel\w*|postpone\w*|reschedul\w*|unfortunately|no longer|reminder|thanks?|congrat\w*)\b/i.test(text);
  return opening && !wants && english(messages.join(' ')) ? `${text} ${opening[3]}` : text;
}
