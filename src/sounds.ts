// Turns text into sounds, so Nyx knows how to say it: "Nothing ships" -> "nˈʌθɪŋ ʃˈɪps".
// The words come from public/voice/words.txt (made from the free CMU Pronouncing Dictionary). One letter there is one sound.
const VOWELS = 'aAuoWIeREiYOJUQ';
const SOUND: Record<string, string> = { a: 'ɑː', A: 'æ', W: 'aʊ', I: 'aɪ', e: 'ɛ', E: 'eɪ', i: 'ɪ', O: 'oʊ', J: 'ɔɪ', U: 'ʊ', Q: 'uː', C: 'tʃ', D: 'ð', g: 'ɡ', j: 'dʒ', N: 'ŋ', r: 'ɹ', S: 'ʃ', T: 'θ', y: 'j', Z: 'ʒ' };
// small words nobody stresses, and names no dictionary knows
const OWN: Record<string, string> = { a: 'u', an: 'An', the: 'Du', to: 'tu', of: 'uv', and: 'And', in: 'in', is: 'iz', it: 'it', for: 'for', you: 'yQ', your: 'yUr', my: 'mI', i: 'I', "i'm": 'Im', at: 'At', on: ',on', what: 'w,ut', how: 'h,W', when: 'w,en', where: 'w,er', about: 'ub,Wt', should: 'S,Ud', could: 'k,Ud', would: 'w,Ud', not: 'n,at', no: "n'O", with: 'wiD', this: 'Dis', that: 'DAt', she: 'SY', he: 'hY', we: 'wY', they: 'DE', are: 'ar', was: 'wuz', be: 'bY', as: 'Az', or: 'or', but: 'but', from: 'frum', her: 'hR', his: 'hiz', me: 'mY', can: 'kAn', do: 'dQ', so: "s'O", its: 'its', "it's": 'its', if: 'if', by: 'bI', will: 'wil', have: 'hAv', has: 'hAz', had: 'hAd',
  neha: "n'Ehu", nyx: "n'iks", sharma: "S'armu", pune: "p'Qnu", mlops: "'em 'el 'ops", kubernetes: "k,Qburn'ETYz", llms: "'el 'el 'emz", chatgpt: "C'At jY pY t'Y", tokenizer: "t'Okun,IzR", vocab: "v'Okab", ok: "Ok'E", okay: "Ok'E" };
const LETTER: Record<string, string> = { a: "'E", b: "b'Y", c: "s'Y", d: "d'Y", e: "'Y", f: "'ef", g: "j'Y", h: "'EC", i: "'I", j: "j'E", k: "k'E", l: "'el", m: "'em", n: "'en", o: "'O", p: "p'Y", q: "ky'Q", r: "'ar", s: "'es", t: "t'Y", u: "y'Q", v: "v'Y", w: "d'ubulyQ", x: "'eks", y: "w'I", z: "z'Y" };
// a last resort for words she has never seen
const RULES: [string, string][] = [['tion', 'Sun'], ['ough', 'O'], ['igh', 'I'], ['tch', 'C'], ['sch', 'sk'], ['ph', 'f'], ['sh', 'S'], ['ch', 'C'], ['th', 'T'], ['ck', 'k'], ['ng', 'N'], ['qu', 'kw'], ['wh', 'w'], ['kn', 'n'], ['ee', 'Y'], ['ea', 'Y'], ['oo', 'Q'], ['ou', 'W'], ['ow', 'O'], ['oa', 'O'], ['ai', 'E'], ['ay', 'E'], ['ey', 'Y'], ['ie', 'Y'], ['oi', 'J'], ['oy', 'J'], ['au', 'o'], ['aw', 'o'], ['ar', 'ar'], ['er', 'R'], ['ir', 'R'], ['ur', 'R'], ['or', 'or'], ['a', 'A'], ['b', 'b'], ['c', 'k'], ['d', 'd'], ['e', 'e'], ['f', 'f'], ['g', 'g'], ['h', 'h'], ['i', 'i'], ['j', 'j'], ['k', 'k'], ['l', 'l'], ['m', 'm'], ['n', 'n'], ['o', 'a'], ['p', 'p'], ['r', 'r'], ['s', 's'], ['t', 't'], ['u', 'u'], ['v', 'v'], ['w', 'w'], ['x', 'ks'], ['y', 'Y'], ['z', 'z']];

export type Words = Map<string, string>;
export function readWords(file: string): Words { // each line keeps the letters it shares with the line before: "4ing" after "abide" is "abiding"
  const words: Words = new Map(); let before = '';
  for (const line of file.split('\n')) { const [head = '', sounds = ''] = line.split(' '), word = before.slice(0, Number(head[0])) + head.slice(1); words.set(word, sounds); before = word; }
  return words;
}

const last = (s: string): string => s.at(-1) ?? '';
function spell(word: string): string {
  let out = '', rest = word.replace(/(.)\1/g, '$1');
  const long = /^(.*[^aeiou])([aiou])([^aeiouwxy])e$/.exec(rest); // "made", "code": the silent e makes the vowel long
  if (long) return `${long[1] ? spell(long[1]).replace(/'/g, '') : ''}'${{ a: 'E', i: 'I', o: 'O', u: 'Q' }[long[2]!]}${spell(long[3]!)}`;
  if (rest.length > 3) rest = rest.replace(/([^aeiou])e$/, '$1');
  while (rest) { const [from, to] = RULES.find(([r]) => rest.startsWith(r)) ?? [rest[0]!, '']; out += to; rest = rest.slice(from.length); }
  return out.replace(new RegExp(`[${VOWELS}]`), "'$&");
}
export function sayWord(word: string, words: Words): string {
  const known = OWN[word] ?? words.get(word); if (known) return known;
  for (const [end, stem] of [["'s", word.slice(0, -2)], ['s', word.slice(0, -1)], ['es', word.slice(0, -2)]] as const) if (word.endsWith(end) && (OWN[stem] ?? words.get(stem))) { const s = sayWord(stem, words); return s + (/[szSZCj]/.test(last(s)) ? 'iz' : /[ptkfT]/.test(last(s)) ? 's' : 'z'); }
  for (const stem of word.endsWith('ed') ? [word.slice(0, -2), word.slice(0, -1), word.slice(0, -3)] : []) if (words.has(stem)) { const s = words.get(stem)!; return s + (/[td]/.test(last(s)) ? 'id' : /[pkfsSCT]/.test(last(s)) ? 't' : 'd'); }
  for (const stem of word.endsWith('ing') ? [word.slice(0, -3), `${word.slice(0, -3)}e`, word.slice(0, -4)] : []) if (words.has(stem)) return `${words.get(stem)!}iN`;
  for (let i = word.length - 3; i > 2; i--) { const a = words.get(word.slice(0, i)), b = words.get(word.slice(i)); if (a && b) return a + b.replace("'", ','); } // "flowguard" is "flow" and "guard"
  return spell(word);
}

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
export function number(n: number): string {
  if (n < 20) return ONES[n]!;
  if (n < 100) return TENS[Math.floor(n / 10) - 2]! + (n % 10 ? ` ${ONES[n % 10]}` : '');
  for (const [size, name] of [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand'], [100, 'hundred']] as const) if (n >= size) return `${number(Math.floor(n / size))} ${name}${n % size ? ` ${number(n % size)}` : ''}`;
  return '';
}

// one letter per sound -> the signs her voice learned with
function signs(code: string): string {
  let out = '', stress = '';
  const plain = code.replace(/['",]/g, '');
  for (let i = 0, k = 0; i < code.length; i++) {
    const c = code[i]!;
    if (c === "'" || c === ',') { stress = c === "'" ? 'ˈ' : 'ˌ'; continue; }
    const next = plain[k + 1] ?? '', loud = !!stress, vowel = VOWELS.includes(c);
    let s = SOUND[c] ?? c;
    if (c === 'u') s = loud ? 'ʌ' : k ? 'ə' : 'ɐ'; else if (c === 'R') s = loud ? 'ɜː' : 'ɚ'; else if (c === 'Y') s = !loud && !next && /['",]/.test(code) ? 'i' : 'iː'; else if (c === 'o') s = /[fsTn]/.test(next) ? 'ɔ' : 'ɔː';
    else if (c === 't' && k && VOWELS.includes(next) && next && VOWELS.includes(plain[k - 1]!) && !/['",]/.test(code[i + 1] ?? '')) s = 'ɾ'; // "city", "better"
    out += (vowel ? stress : '') + s; if (vowel) stress = ''; k++;
  }
  return out;
}

export function toSounds(text: string, words: Words): string {
  const parts = text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/(\d),(?=\d{3})/g, '$1').replace(/%/g, ' percent').replace(/&/g, ' and ').replace(/\+/g, ' plus ').replace(/@/g, ' at ').match(/\d+|[A-Za-z]+(?:'[A-Za-z]+)?|[.!?,;:]/g) ?? [];
  let out = '';
  parts.forEach((part, i) => {
    if (/[.!?,;:]/.test(part)) { if (out && !/[.!?,]$/.test(out)) out += part === ';' || part === ':' ? ',' : part; return; }
    const low = part.toLowerCase(), said = /^\d+$/.test(part) ? (part.length > 12 ? [...part].map(Number).map(number).join(' ') : number(Number(part))).split(' ').map((w) => sayWord(w, words))
      : part.length > 1 && part.length < 6 && part === part.toUpperCase() && !OWN[low] && (part !== text || part.length < 4) && !/[AEIOU].*[AEIOU]|^[A-Z][AEIOU][A-Z]$/.test(part) || !/[aeiouy]/.test(low) && !words.has(low) && !OWN[low] ? [...low.replace(/'/g, '')].map((l) => LETTER[l]!)
        : [low === 'the' && /^[aeiou]/i.test(parts[i + 1] ?? '') ? 'DY' : sayWord(low, words)];
    for (const one of said.join(' ').split(' ').map(signs)) out += (/ɚ$/.test(out) && /^[ˈˌ]?[aeouæɐɑɔəɛɜɪʊʌi]/.test(one) ? 'ɹ' : '') + (out ? ' ' : '') + one; // "later on" is "laterr on"
  });
  return out && !/[.!?]$/.test(out) ? `${out.replace(/,$/, '')}.` : out;
}
