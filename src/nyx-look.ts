// "Look inside her head", in Nyx's notebook: ask something and see every step in between.
// It is her real brain, running in this browser. Everything it returns is put on the page as plain text.
import type { Guess, Look } from './nyx-brain.ts';

type Draw = (svg: SVGSVGElement, topics: Guess[], needs: number) => void; // the hand-drawn bars

const TRY = ['whats her cgpa', 'how long until she graduates', '9am in new york', 'is she free'];

export function lookInside(root: HTMLElement, draw: Draw): () => void {
  root.innerHTML = `<form class="lookin"><input value="we need python and go" maxlength="160" autocomplete="off" aria-label="A question for Nyx"><button type="submit">think</button></form>
  <p class="try">or try ${TRY.map((q) => `<button type="button">${q}</button>`).join(' ')}</p><div class="steps" aria-live="polite"></div>`;
  const form = root.querySelector('form')!, box = root.querySelector('input')!, steps = root.querySelector<HTMLElement>('.steps')!;
  let brain: Worker | null = null, asked = 0;

  const add = (parent: Element, tag: string, className = '', text = '') => {
    const e = document.createElement(tag);
    e.className = className;
    e.textContent = text;
    parent.append(e);
    return e;
  };
  const step = (n: number, title: string) => { const s = add(steps, 'div', 'step'); s.style.animationDelay = `${(n - 1) * 0.35}s`; add(s, 'b', '', `${n}. ${title}`); return s; };

  function show({ pieces, topics, needs, read, reply }: Look) {
    steps.replaceChildren();
    const cut = add(step(1, 'cuts it into pieces'), 'span', 'pcs');
    pieces.forEach((p) => add(cut, 'i', p.startsWith(' ') ? 'gap' : '', p.trim() || '·'));
    if (!pieces.length) add(cut, 'span', '', "nothing she can read");
    const guess = step(2, reply.source === 'steps' && !reply.rule ? `makes a plan: ${reply.topics.map((t) => t.label).join(' + ')}` : 'guesses the topic'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'dia');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', topics.map((t) => `${t.label} ${percent(t.sure)}`).join(', '));
    guess.append(svg);
    draw(svg, reply.steps?.length ? topics.slice(0, 3) : topics, needs);
    const fact = step(3, 'reads my fact sheet');
    add(fact, 'span', read.length ? 'line' : '', !reply.topic ? `not yet, she has to be ${percent(needs)} sure first` : read.length ? read.join(' ') : 'nothing on it about this');
    if (reply.steps?.length) {
      add(step(4, 'works it out'), 'span', '', reply.steps.join(' → '));
    }
    const said = step(steps.childElementCount + 1, reply.topic ? 'answers' : 'asks back');
    add(said, 'span', 'said', reply.text);
    add(said, 'small', '', `${Math.round(reply.ms)} ms${reply.source === 'sheet' ? ', word for word from the sheet' : reply.source === 'steps' ? ', she planned it and code did the sums' : ''}`);
  }

  function ask(question: string) {
    const q = question.trim(), n = ++asked;
    if (!q) { box.focus(); return; }
    box.value = q;
    if (!brain) steps.replaceChildren(add(steps, 'p', 'wait', 'waking her up…'));
    const mind = (brain ??= new Worker(new URL('./nyx-worker.ts', import.meta.url), { type: 'module' }));
    const fail = () => { mind.terminate(); if (brain === mind) brain = null; steps.replaceChildren(add(steps, 'p', 'wait', "Her brain didn't load. Check your connection and press think again.")); };
    mind.onerror = fail;
    mind.onmessage = ({ data }: MessageEvent<{ look?: Look }>) => { if (!data.look) fail(); else if (n === asked) show(data.look); };
    mind.postMessage({ question: q, look: true });
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); ask(box.value); });
  root.querySelectorAll<HTMLButtonElement>('.try button').forEach((b) => { b.onclick = () => ask(b.textContent ?? ''); });
  ask(box.value);
  return () => { brain?.terminate(); brain = null; };
}

const percent = (p: number): string => (p > 0 && p < 0.01 ? 'under 1%' : `${Math.round(100 * p)}%`);
