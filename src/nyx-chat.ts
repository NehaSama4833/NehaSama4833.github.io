// The "ask Nyx" panel. It opens when someone clicks the robot, and only then is her brain downloaded.
// If she had to think in steps, the steps are shown under the answer.
// Everything she says is put on the page as plain text, never as HTML.
import type { Guess, Reply } from './nyx-brain.ts';
import { isLetterRequest } from './letter.ts';
import { MAIL } from './mail.ts';

type Site = {
  go: (view: string, item?: string | null) => void;
  write: (text: string) => void; // to the Contact page, with what they want to tell Neha already filled in
  mood: (mood: string, ms: number) => void;
  moved: () => void; // the panel opened or closed, so the robot may need to step aside
};

export const STARTERS = ['Does she fit my job?', 'What has she built?', 'Can I run a 7B on 8 GB?', 'What were you trained on?', 'Can I have a Nyx about me?', 'What is she working on now?', 'Open to internships?', 'How long until she graduates?', '9am in New York, what time is that for her?', 'Does she know Kubernetes?', 'What did osen find?', 'Any talks?', 'How was this site made?', 'Tell me a joke', 'Are you ChatGPT?', 'How do I reach her?'];
const SECTIONS: Record<string, string> = { projects: 'See her projects', research: 'See her research', resume: 'Open the résumé', contact: 'Write to Neha', community: 'See her community work', socials: 'See all her links', security: 'Open the Security page', writing: 'See her writing' };

export function nyxChat(site: Site) {
  const $ = (id: string) => document.getElementById(id)!;
  const panel = $('ask'), log = $('asklog'), chips = $('askchips'), form = $('askform'), box = $('askin') as HTMLInputElement, speed = $('askspeed'), aloud = $('askaloud');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer: coarse)');
  const asked = new Set<string>(), recent: string[] = []; // her last few lines, so she doesn't repeat a joke
  let brain: Worker | null = null, earlier: string | null = null, busy = false, opener: Element | null = null;

  const wake = () => {
    if (brain) return brain;
    const mind = (brain = new Worker(new URL('./nyx-worker.ts', import.meta.url), { type: 'module' }));
    mind.onerror = () => { if (brain === mind) brain = null; }; // it can break before anyone has asked something. Then the next question starts a new one
    return mind;
  };
  const think = (question: string) => new Promise<Reply>((resolve, reject) => {
    const mind = wake(), fail = () => { clearTimeout(late); mind.terminate(); if (brain === mind) brain = null; reject(new Error('no brain')); };
    const late = setTimeout(fail, 60_000); // never dots forever
    mind.onmessage = ({ data }: MessageEvent<{ reply: Reply | null }>) => { clearTimeout(late); if (data.reply) resolve(data.reply); else fail(); };
    mind.onerror = fail;
    mind.postMessage({ question, earlier, recent });
  });

  const add = (parent: Element, tag: string, className = '', text = '') => {
    const e = document.createElement(tag);
    e.className = className;
    e.textContent = text;
    parent.append(e);
    return e;
  };
  // Keep the newest message in view. If it is taller than the window, show its beginning.
  const down = () => {
    const last = log.lastElementChild as HTMLElement | null;
    log.scrollTop = last && last.offsetHeight > log.clientHeight - 24 ? last.offsetTop - log.offsetTop - 10 : log.scrollHeight;
  };
  const bubble = (who: 'n' | 'u', text = '') => { const b = add(log, 'div', `b ${who}`, text); down(); return b; };
  const button = (parent: Element, className: string, text: string, run: () => void) => { const b = add(parent, 'button', className, text) as HTMLButtonElement; b.type = 'button'; b.onclick = run; };

  function offer(questions: string[]) {
    chips.replaceChildren();
    for (const q of questions) button(chips, 'chip', q, () => void ask(q));
    down();
  }

  async function write(b: HTMLElement, text: string, whole = text) {
    aloud.textContent = whole; // screen readers get the whole answer at once
    b.textContent = '';
    if (calm.matches || panel.hidden) { b.textContent = text; down(); return; }
    site.mood('talk', text.length * 14 + 400);
    for (const word of text.split(' ')) {
      b.textContent += (b.textContent ? ' ' : '') + word;
      down();
      if (!panel.hidden) await new Promise((r) => setTimeout(r, 34));
    }
  }

  // How she worked it out: a job gets one line per requirement, everything else its steps in order.
  function working(b: Element, { checks, steps }: Reply) {
    if (checks?.length) {
      const list = add(b, 'ul', 'askchecks');
      for (const { what, ok, why } of checks) {
        const row = add(list, 'li', ok ? 'yes' : ok === false ? 'no' : 'maybe');
        row.setAttribute('aria-label', `${what}: ${ok ? 'yes' : ok === false ? 'no' : 'ask her'}, ${why}`);
        add(row, 'b', '', what);
        add(row, 'span', '', why);
      }
    } else if (steps?.length) {
      const list = add(b, 'ol', 'asksteps');
      for (const step of steps) add(list, 'li', '', step);
    }
  }

  // Under an answer: how she got there, a button to the matching part of the site, and any link from the fact sheet.
  function extras(b: Element, reply: Reply, go = true) {
    working(b, reply);
    add(b, 'div', 'mono asktrace', [...reply.topics.map((t) => t.label), reply.rule ? ({ 'do:fit': 'read as a job ad', 'do:gpu': 'read as a GPU question' }[reply.topic ?? ''] ?? 'by rule, not a guess') : `${Math.round(reply.topics[0]!.sure * 100)}% sure`, `${Math.round(reply.ms)} ms`, ...(reply.source === 'sheet' ? ['quoted from the fact sheet'] : reply.source === 'steps' ? ['worked out from the fact sheet'] : [])].join(' · '));
    const places = !go ? [] : [...new Map(reply.topics.filter((t): t is Guess & { go: string } => !!t.go).map((t) => [t.go, t])).values()];
    if (!places.length && !reply.links.length) { down(); return; }
    const row = add(b, 'div', 'askgo'), about = reply.letter;
    if (about) button(row, 'btn', 'Write to Neha about it', () => { close(false); site.write(about); }); // the letter starts with what this job needs
    else for (const { go } of places) {
      const [view = '', item] = go.split('/');
      button(row, 'btn', item === 'nyx' ? 'Look inside my head' : item ? `Open ${item.replace(/-$/, '')}` : SECTIONS[view] ?? view, () => { close(false); site.go(view, item ?? null); });
    }
    for (const { label, url } of reply.links) {
      const a = add(row, 'a', 'btn ghost', `${label} ↗`) as HTMLAnchorElement;
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
    }
    down();
  }

  // The way back to Neha. Nothing leaves the browser by itself: this fills in an email, and the visitor decides if it is sent.
  const toNeha = (parent: Element, className: string, label: string, subject: string, body: string) => {
    const a = add(parent, 'a', className, label) as HTMLAnchorElement;
    a.href = `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };
  const short = (q: string) => (q.length > 600 ? `${q.slice(0, 600).trimEnd()}…` : q);
  function report(b: Element, question: string, reply: Reply) {
    if (/^(private|inject|impersonate|insult|compliment|offtopic|others|rules|hi|howareyou|thanks|bye|ok|joke|human|huh|hindi|care|nyxpoem|nyxlove|nyxlife)$/.test(reply.topic ?? '')) return;
    if (!reply.topic || reply.topic === 'unknown' || /not on my sheet|Neha would know|You could ask her/.test(reply.text)) {
      b.querySelector('.askgo')?.remove();
      toNeha(add(b, 'div', 'askgo'), 'btn', 'Send this question to Neha', 'A question Nyx could not answer', `Hi Neha,\n\nI asked Nyx: "${short(question)}"\n\nShe didn't know. Can you tell me?`);
    } else toNeha(b.querySelector('.asktrace') ?? b, 'askwrong', 'wrong answer?', 'Nyx got this wrong', `Hi Neha,\n\nI asked Nyx: "${short(question)}"\n\nShe said: "${short(reply.text)}"\n\nThat's not right, because `);
    down();
  }

  const next = (reply: Reply) => {
    if (reply.source === 'ask') return reply.topics.map((t) => t.label);
    const own = /^[pr]:/.test(reply.topic ?? '') ? ['Tell me more'] : reply.topic === 'do:gpu' ? ['Does a 70B fit on two 3090s?', 'What fits on 12 GB?'] : [];
    return [...own.filter((q) => !asked.has(`${reply.topic} ${q}`)), ...STARTERS.filter((q) => !asked.has(q))].slice(0, 3);
  };

  async function ask(question: string) {
    if (busy) return;
    busy = true;
    chips.replaceChildren();
    asked.add(question).add(`${earlier} ${question}`);
    bubble('u', question.length > 280 ? `${question.slice(0, 220).trimEnd()}… (${question.length.toLocaleString('en-US')} letters)` : question); // a pasted job ad would fill the whole window
    const b = bubble('n');
    const dots = add(b, 'span', 'typing');
    for (let i = 0; i < 3; i++) add(dots, 'i');
    site.mood('think', 4000);
    try {
      if (isLetterRequest(question)) { // "draft a letter to ask neha if..." is a job for the Contact page, not a question
        await write(b, "Happy to! I'll turn that into a letter, you can change anything you like, and it goes out from your own email.");
        button(add(b, 'div', 'askgo'), 'btn', 'Write that letter', () => { close(false); site.write(question); });
        offer(STARTERS.filter((q) => !asked.has(q)).slice(0, 2));
        return;
      }
      const reply = await think(question);
      speed.textContent = `${Math.round((reply.tokens / reply.ms) * 1000)} tok/s, no server`;
      earlier = reply.topic ?? earlier;
      recent.splice(0, recent.length, ...recent.slice(-5), reply.text);
      await write(b, (reply.checks?.length ?? 0) > 3 ? reply.text.split(/(?<=\.) (?=[A-Z])/)[0]! : reply.text, reply.text); // a long job ad: the headline, the list below has the rest
      if (reply.topic === 'care') { offer([]); return; } // someone having a hard time doesn't need statistics and suggestions
      const paste = reply.topic === 'do:fit' && reply.source !== 'steps'; // she just asked for a job ad
      if (reply.source !== 'ask') extras(b, reply, !paste);
      if (!paste) report(b, question, reply);
      offer((reply.checks?.length ?? 0) > 3 ? next(reply).slice(0, 1) : next(reply)); // a long list needs the room
      box.placeholder = paste ? 'Paste the job ad here…' : 'Ask, or paste a job ad…';
      if (paste && !touch.matches) box.focus();
    } catch {
      await write(b, "My brain didn't load. Maybe you're offline, or the site changed while this page was open. Reload it and ask me again?");
      button(add(b, 'div', 'askgo'), 'btn', 'Reload the page', () => location.reload());
      offer([question]);
    } finally {
      busy = false;
    }
  }

  function open(from: Element | null = null) {
    if (!panel.hidden) { box.focus(); return; }
    opener = from;
    panel.hidden = false;
    document.body.classList.add('asking');
    wake(); // starts loading while they type
    if (!log.childElementCount) {
      void write(bubble('n'), "Hi! Ask me anything about Neha, or paste a job ad and I'll check if she fits. I'm a tiny brain running inside your browser, so nothing you type leaves it.");
      offer(STARTERS.slice(0, 3));
    }
    site.moved();
    if (touch.matches) panel.focus(); else box.focus(); // on a phone the keyboard would cover the suggestions
  }

  function close(back = true) {
    if (panel.hidden) return;
    panel.hidden = true;
    document.body.classList.remove('asking');
    site.moved();
    if (back && opener instanceof HTMLElement) opener.focus();
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = box.value.trim();
    if (!q || busy) return;
    box.value = '';
    void ask(q);
  });
  $('askclose').addEventListener('click', () => close());
  $('askhow').addEventListener('click', () => { close(false); site.go('projects', 'nyx'); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden && !document.querySelector('dialog[open]')) { // the search on top goes first
     e.stopImmediatePropagation(); close(); } }, true);
  // keep the panel above a phone's keyboard
  const lift = () => panel.style.setProperty('--lift', `${Math.max(0, innerHeight - (visualViewport?.height ?? innerHeight) - (visualViewport?.offsetTop ?? 0))}px`);
  visualViewport?.addEventListener('resize', lift);
  visualViewport?.addEventListener('scroll', lift);

  return { open, close, ask, think: (q: string) => { earlier = null; return think(q); }, box: () => (panel.hidden ? null : panel.getBoundingClientRect()) };
}
