// "How she learned", in Nyx's notebook: the same question, answered by Nyx after 1 minute of training, 2 minutes... until today.
// Each younger Nyx is a real brain from one training run (nyx/ages), and is only downloaded when someone picks that age.
import type { Look } from './nyx-brain.ts';

type Age = { file: string | null; old: string; short: string; right: number }; // file: null is the Nyx of today. right: % of the exam she never studied for
type Draw = (svg: SVGSVGElement, ages: Age[], at: number) => [number, number]; // where the first and the last age are, as a share of the width

export const ASK_AGES = ["what's her cgpa", 'what is fuuin', 'can you write a poem', 'why no gpu'];

const old = (m: number) => (m === 0 ? 'before any training' : m < 1 ? `after ${60 * m} seconds` : `after ${m} minute${m === 1 ? '' : 's'}`);

export function growUp(root: HTMLElement, young: { minutes: number; right: number }[], today: number, draw: Draw): () => void {
  const ages: Age[] = [...young.map(({ minutes: m, right }) => ({ file: String(m), old: old(m), short: m === 0 ? '0' : m < 1 ? `${60 * m} s` : m === 1 ? '1 min' : String(m), right })), { file: null, old: 'today', short: 'now', right: today }];
  root.innerHTML = `<svg class="dia" role="img" aria-label="How much of an exam she got right: ${ages.map((a) => `${a.old}, ${Math.round(a.right)}%`).join('; ')}"></svg>
  <div class="toy"><input type="range" min="0" max="${ages.length - 1}" value="2" aria-label="How long she has been training"></div>
  <form class="lookin"><input value="${ASK_AGES[0]}" maxlength="160" autocomplete="off" aria-label="A question for every Nyx"><button type="submit">ask</button></form>
  <p class="try">or ask ${ASK_AGES.slice(1).map((q) => `<button type="button">${q}</button>`).join(' ')}</p>
  <p class="grown" aria-live="polite"><b></b> <span></span><small></small></p>`;
  const svg = root.querySelector('svg')!, slide = root.querySelector<HTMLInputElement>('.toy input')!, form = root.querySelector('form')!, box = form.querySelector('input')!;
  const [name, says, sure] = ['b', 'span', 'small'].map((tag) => root.querySelector<HTMLElement>(`.grown ${tag}`)!) as [HTMLElement, HTMLElement, HTMLElement];
  let brain: Worker | null = null, asked = 0, soon = 0;

  function ask() {
    const age = ages[+slide.value]!, question = box.value.trim(), n = ++asked;
    if (!question) { box.focus(); return; }
    const mind = (brain ??= new Worker(new URL('./nyx-worker.ts', import.meta.url), { type: 'module', name: 'ages' }));
    const fail = () => { if (n !== asked) return; mind.terminate(); brain = null; says.className = 'wait'; says.textContent = "This one didn't load. Check your connection, reload the page and try again."; };
    mind.onerror = fail;
    mind.onmessage = ({ data }: MessageEvent<{ look?: Look; n?: number }>) => {
      if (!data.look) { fail(); return; }
      if (data.n !== asked) return; // the slider has moved on
      const { topics: [guess], reply } = data.look;
      says.className = 'said';
      says.textContent = reply.text.length > 150 ? `${reply.text.slice(0, 150).trimEnd()}…` : reply.text || '…';
      sure.textContent = guess && age.file ? ` she thinks it's about "${guess.label}", ${Math.round(100 * guess.sure) || 'under 1'}% sure` : '';
    };
    mind.postMessage({ question, look: true, n, ...(age.file ? { age: age.file, raw: true } : {}) }); // the young ones without their safety checks
  }
  function move() {
    const age = ages[+slide.value]!;
    const [from, to] = draw(svg, ages, +slide.value); // the slider is the time axis, so its button sits right under the dot
    slide.style.cssText = `margin-left:calc(${100 * from}% - 14px);width:calc(${100 * (to - from)}% + 28px)`;
    slide.setAttribute('aria-valuetext', age.old);
    name.textContent = `${age.old}:`;
    says.className = 'wait';
    says.textContent = 'thinking…';
    sure.textContent = '';
    clearTimeout(soon);
    soon = window.setTimeout(ask, 180); // not for every age the slider passes on the way
  }
  slide.oninput = move;
  form.onsubmit = (e) => { e.preventDefault(); ask(); };
  root.querySelectorAll<HTMLButtonElement>('.try button').forEach((b) => { b.onclick = () => { box.value = b.textContent ?? ''; ask(); }; });
  move();
  return () => { clearTimeout(soon); brain?.terminate(); brain = null; };
}
