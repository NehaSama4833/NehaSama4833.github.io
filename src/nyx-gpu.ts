// "Can I run a 7B model on 8 GB?" Nyx only has to notice that someone is asking this. The sums are plain code, and every step is shown.
//
// weights × bytes per weight = memory for the weights. That part is exact: kakunin checked it byte for byte in 36 runs.
// On top comes what the chat itself needs (KV cache, buffers). 20% is a common rule of thumb, not a promise, so she says so.
import type { Worked } from './nyx-steps.ts';

export type Cards = Record<string, string>; // RTX 4090 -> "24 / 16": GB on a desktop, GB in a laptop. From nyx/gpus.txt

const ROOM = 1.2, WORDS: Record<string, number> = { one: 1, a: 1, two: 2, dual: 2, 'a pair of': 2, three: 3, four: 4, six: 6, eight: 8 };
// Models people name without their size, in billions of weights
const KNOWN: [RegExp, string, number][] = [[/\bmixtral(?![\s-]*8x22)\b|\b8x7b\b/, 'Mixtral 8x7B', 46.7], [/\b8x22b?\b/, 'Mixtral 8x22B', 141], [/\bgpt-?2\b/, 'GPT-2', 0.124], [/\btiny\s?llama\b/, 'TinyLlama', 1.1], [/\bphi-?\s?2\b/, 'Phi-2', 2.7], [/\bphi-?\s?3[\s-]?mini\b/, 'Phi-3 mini', 3.8], [/\bmistral[\s-]nemo\b/, 'Mistral Nemo', 12]];

const round = (n: number): string => String(n >= 20 ? Math.round(n) : Math.round(n * 10) / 10);
const gb = (n: number): string => (n >= 1 ? `${round(n)} GB` : `${Math.max(1, Math.round(n * 1000))} MB`);
const size = (n: number): string => (n >= 1 ? `${n >= 10 ? Math.round(n) : round(n)}B` : `${Math.round(n * 1000)}M`);

type Asked = { billions: number | null; called: string; bits: number | null; memory: number | null; from: string; shared: boolean };

export function read(message: string, cards: Cards): Asked {
  const text = message.toLowerCase().replace(/(\d),(\d{3})\b/g, '$1$2').replace(/[\u2018\u2019]/g, "'").replace(/\b(rtx|gtx|rx)(?=\d)/g, '$1 ');
  // how many weights
  const known = KNOWN.find(([has]) => has.test(text)), n = /(?<![\d.x])(\d+(?:\.\d+)?)\s?-?(b|bn|billion|m|million|mil)(?![a-z0-9])(?!\s*(?:context|tokens?|users))/.exec(text);
  const billions = known ? known[2] : n ? Number(n[1]) / (n[2]!.startsWith('m') ? 1000 : 1) : null;
  // how many bits for each
  const b = /(?<![\d.])(2|3|4|5|6|8|16|32)[\s-]?bits?\b/.exec(text)?.[1] ?? /\b(?:int|uint|fp|bf|q|nf|float|bfloat|w)[\s_-]?(2|3|4|5|6|8|16|32)(?!\d)/.exec(text)?.[1]
    ?? (/\bhalf[\s-]precision\b/.test(text) ? '16' : /\bfull[\s-]precision\b/.test(text) ? '32' : /\b(gptq|awq|gguf|quanti[sz]ed|quanti[sz]ation|quant)\b/.test(text) ? '4' : undefined);
  // how much memory: a number of GB, or a card she knows
  const said = [...text.matchAll(/(?<![\w.])(\d+(?:\.\d+)?)\s?(?:gb|gib|gigs?|gigabytes?|g)\b(?!\/)/g)][0];
  let memory = said ? Number(said[1]) : null, from = '';
  for (const [name, sizes] of Object.entries(cards).sort((x, y) => y[0].length - x[0].length)) {
    const short = name.toLowerCase().replace(/^(?:rtx|gtx|rx) /, ''), hit = new RegExp(`(?:\\b(\\d|${Object.keys(WORDS).join('|')})\\s?x?\\s*)?(?:(?:nvidia|amd|geforce|radeon|tesla|rtx|gtx|rx)[\\s-]*)*(?<![\\w.])${short.replace(/ /g, '[\\s-]?')}s?(?![\\w])(?:\\s?x\\s?(\\d)\\b)?`).exec(text);
    if (!hit) continue;
    const [desk = '', lap] = sizes.split(' / '), laptop = lap && /\b(laptop|mobile|notebook)\b/.test(text), all = (laptop ? lap : desk).split(' or ').map(Number), many = Number(hit[2] ?? WORDS[hit[1] ?? ''] ?? hit[1] ?? 1) || 1;
    const one = said && all.includes(Number(said[1])) ? Number(said[1]) : all[0]!;
    if (said && !all.includes(Number(said[1]))) break; // "my 3090 pc has 64 gb": then the number is about something else, but it is what they said
    memory = one * many;
    from = `${laptop ? 'a laptop ' : ''}${name} has ${all.join(' or ')} GB${all.length > 1 && !said ? `, so I take ${one}` : ''}${many > 1 ? `, and ${many} of them have ${memory} GB together` : ''}`;
    break;
  }
  return { billions, called: known ? known[1] : billions === null ? '' : `${/^(8|11|18)(\D|$)/.test(size(billions)) ? 'an' : 'a'} ${size(billions)} model`, bits: b ? Number(b) : null, memory, from: from || (memory === null ? '' : `you have ${round(memory)} GB`), shared: !from && /\b(mac|macbook|imac|m[1-5]|ram|cpu|pi|phone|laptop)\b/.test(text) };
}

export function fits(message: string, cards: Cards): Worked | null {
  const { billions, called, bits, memory, from, shared } = read(message, cards), steps: string[] = [], done = (text: string): Worked => ({ text, steps, read: [] });
  const weigh = (b: number, w = bits ?? 16) => (b * w) / 8, bytes = (w: number) => `${w / 8} byte${w === 8 ? '' : 's'}`;
  if (billions === null && memory === null) return null;

  if (billions === null) { // what is the biggest one that fits?
    const room = memory! / ROOM, at = bits ? [bits] : [16, 8, 4];
    steps.push(from, `keep some room for the chat: ${round(memory!)} divided by 1.2 is ${round(room)} GB for the weights`, ...at.map((w) => `${w}-bit is ${bytes(w)} a weight: ${size((room * 8) / w)}`));
    return done(`With ${round(memory!)} GB you can run about ${at.map((w) => `${size((room * 8) / w)} in ${w}-bit`).join(', ').replace(/, ([^,]*)$/, ' or $1')}. That already leaves some room for the chat.${shared ? ' Everything else on that computer uses the same memory, so close a few tabs.' : ''}`);
  }

  const w = bits ?? 16, need = weigh(billions), start = `${called} has ${billions >= 1 ? `${round(billions)} billion` : `${Math.round(billions * 1000)} million`} weights`;
  steps.push(start, `${bits ? '' : 'the usual '}${w}-bit is ${bytes(w)} a weight: ${gb(need)}`);
  const smaller = [8, 4].filter((x) => x < w);
  if (memory === null) { // only the size
    const others = smaller.map((x) => `${gb(weigh(billions, x))} in ${x}-bit`), total = need * ROOM;
    steps.push(...smaller.map((x) => `${x}-bit: ${gb(weigh(billions, x))}`), `20% on top for the chat: ${gb(total)}`);
    return done(`${called.charAt(0).toUpperCase()}${called.slice(1)} needs ${gb(need)} in ${w}-bit${others.length ? `, or ${others.join(' and ')}` : ''}. That's only the weights. For chatting add about 20%, so look for ${gb(total)}${others.length ? ` in ${w}-bit` : ''}.`);
  }

  steps.push(from);
  const total = need * ROOM, ok = total <= memory, close = !ok && need <= memory, have = `${round(memory)} GB`;
  steps.push(`the chat needs room, too. The rule of thumb is 20% on top: ${gb(total)}`);
  const better = ok ? undefined : smaller.find((x) => weigh(billions, x) * ROOM <= memory);
  if (better) steps.push(`${better}-bit is ${bytes(better)} a weight: ${gb(weigh(billions, better))}`);
  let text = ok ? `Yes, that fits. The weights are ${gb(need)} in ${w}-bit and you have ${have}.` : close ? `It's tight. The weights alone are ${gb(need)} of your ${have} in ${w}-bit, and the chat needs room, too.` : `No, not like that. It needs ${gb(need)} in ${w}-bit and you have ${have}.`;
  if (better) text += ` In ${better}-bit it's ${gb(weigh(billions, better))}, and that fits.`;
  else if (!ok && !close) {
    const least = Math.min(w, 4), last = weigh(billions, least), most = (memory / ROOM / least) * 8;
    if (least < w) steps.push(`even in ${least}-bit it's ${gb(weigh(billions, least))}`);
    steps.push(`the most for ${have} in ${least}-bit: ${size(most)}`);
    text += least < w && last <= memory ? ` In ${least}-bit it's ${gb(last)}, which just about fits, with hardly any room for the chat.` : `${least < w ? ` Even in ${least}-bit it's ${gb(last)}.` : ''} About ${size(most)} is the most you can run there.`;
  }
  if (/\b(train|training|fine[\s-]?tun\w*|q?lora)\b/i.test(message)) text = `Just running it: ${text.charAt(0).toLowerCase()}${text.slice(1)} Training needs several times more memory, and I can't work that out yet.`;
  else if (/\b(context|users?|batch|tokens)\b/i.test(message)) text += ' Long chats and many users at once need more on top.';
  else if (shared) text += ' Everything else on that computer uses the same memory, though.';
  return done(text);
}
