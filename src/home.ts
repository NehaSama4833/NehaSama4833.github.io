// The home page, below her name. One picture language for everything: a dot is one try, and red is where it broke.
import { overload } from './overload.ts';

type Found = { to: string; of: number; bad: number; head: string; text: string };
// The numbers are the ones from the projects themselves (tests/home.test.ts compares them with catalog.ts).
export const FOUND: Found[] = [
  { to: '/projects/flowguard/', of: 195, bad: 5, head: '190 of 195 attacks stopped', text: "I put a guard around an AI agent, outside the model. It caught almost everything. It also broke 5 of 30 normal tasks, so it's not free." },
  { to: '/projects/regress/', of: 100, bad: 47, head: '47 of 100 healthy models blamed', text: 'Retrain a model and its score always moves a little. Compare it with one old run, like most people do, and you call that a bug almost half the time.' },
  { to: '/projects/mihari/', of: 100, bad: 22, head: '22 of 100 good releases thrown away', text: "That's what you get if you check the dashboard every hour and stop at the first scare. Look only once, at the end, and it's 5." },
  { to: '/projects/fuuin/', of: 16, bad: 0, head: '16 of 16 evil files caught', text: 'A model file can hide code that runs when you open it. My scanner finds it without opening anything. picklescan found 14 of the same 16.' },
  { to: '/research/saigen/', of: 6, bad: 6, head: '6 runs, 6 different models', text: 'Same code, same seed, one forgotten shuffle. "I set the seed" is a nice story.' },
];

// always the same "random" numbers, so the pen strokes and the red dots don't jump around
function dice(seed: number): () => number { let s = seed; return () => (s = (s * 48271) % 2147483647) / 2147483647; }
function pick(of: number, bad: number, seed = 7): Set<number> {
  const roll = dice(seed), all = Array.from({ length: of }, (_, i) => i);
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [all[i], all[j]] = [all[j]!, all[i]!]; }
  return new Set(all.slice(0, bad));
}

// Dots, and a cross in red pen for each one that went wrong. The cross makes it readable without the colour, too.
export function dots(kinds: string, columns: number): string {
  const step = 14, rows = Math.ceil(kinds.length / columns), roll = dice(columns * 31 + kinds.length), j = () => ((roll() - 0.5) * 2.4).toFixed(1);
  const marks = [...kinds].map((k, i) => {
    const x = (i % columns) * step + step / 2, y = Math.floor(i / columns) * step + step / 2;
    if (k === 'x') return `<path class="cross" d="M${x - 4.6} ${y - 4.4}q${j()} ${j()} 9.2 ${8.6 + +j() / 3}M${x + 4.4} ${y - 4.8}q${j()} ${j()} -9 ${9.4 + +j() / 3}"/>`;
    return `<circle cx="${x}" cy="${y}" r="${k === 'o' ? 3.4 : 4}"${k === 'o' ? ' class="ring"' : ''}/>`;
  });
  return `<svg class="dots" viewBox="0 0 ${columns * step} ${rows * step}" aria-hidden="true">${marks.join('')}</svg>`;
}
export const tries = ({ of, bad }: Found): string => { const red = pick(of, bad); return Array.from({ length: of }, (_, i) => (red.has(i) ? 'x' : '.')).join(''); };

const CROWD = 108; // as many as there are at the end of the slider
const seconds = (n: number): string => (n < 10 ? n.toFixed(1) : String(Math.round(n)));

type Site = { synced: string | null; checked: number; exam: string }; // exam: one letter per question Nyx was asked, r(ight), a(sked back) or w(rong)
export function home({ synced, checked, exam }: Site): void {
  const count = (c: string): number => [...exam].filter((r) => r === c).length;
  const box = document.getElementById('more')!, wide = (n: number): number => (n > 150 ? 39 : n > 50 ? 20 : n > 10 ? 8 : 6);
  box.innerHTML = `
  <section class="part" id="queue" aria-labelledby="queueh">
    <p class="note">for example</p>
    <h2 id="queueh">The speed test said <span class="wrong">1.3 seconds<svg viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><path d="M2 24C40 17 82 27 118 19S176 15 198 20"/></svg></span> <span class="pen">18.5!</span></h2>
    <p class="tell">This AI server can help 4 people at once. When more show up, they wait in line. But the usual speed test starts its stopwatch only when it's your turn, so it never sees the line.</p>
    <div class="scene">
      <div class="crowd"><div class="people" aria-hidden="true">${'<i></i>'.repeat(CROWD)}</div><p class="note" id="lineup"></p></div>
      <div class="door"><span class="note">stopwatch <br>starts here</span></div>
      <div class="server"><div aria-hidden="true">${'<span><i></i></span>'.repeat(4)}</div><p>4 at a time</p></div>
    </div>
    <div class="turn">
      <label for="rate"><b id="raten">12</b> people a second</label>
      <input id="rate" type="range" min="1" max="14" step="1" value="12">
      <dl><div><dt>the test says</dt><dd id="says">1.3 s</dd></div><div class="bad"><dt>they really wait</dt><dd id="really">18.5 s</dd></div></dl>
    </div>
    <p class="fine"><span id="turnt" aria-live="polite">These are the numbers from my real run. Drag it and it runs again, in your browser.</span> Both waits are the ones of the unluckiest 1 in 100 people. <a href="/projects/plumbline/">How I found out</a></p>
  </section>

  <section class="part" aria-labelledby="foundh">
    <h2 id="foundh">Then I kept breaking things</h2>
    <p class="tell">Every dot is one try. Red is where it broke. Where I ran thousands, you see them per hundred.</p>
    <div class="found">${FOUND.map((f, i) => `<a class="find f${i}" href="${f.to}"><div>${dots(tries(f), wide(f.of))}</div><h3>${f.head}</h3><p>${f.text}</p></a>`).join('')}</div>
    <p class="fine"><a href="/projects/">All 15 projects</a> <a href="/research/">All 9 experiments</a></p>
  </section>

  <section class="part nyxp" aria-labelledby="nyxh2">
    <div>
      <p class="note">and I made her</p>
      <h2 id="nyxh2">I trained my own tiny language model</h2>
      <p class="tell">Nyx has about 1 million parameters. The big ones have billions. She runs inside your browser, knows one page of facts about me, and tells you when she doesn't know something.</p>
      <form id="homeask"><input id="homeq" type="text" maxlength="600" autocomplete="off" aria-label="Your question for Nyx" placeholder="Ask her something about me"><button class="btn" type="submit">Ask Nyx</button></form>
      <p class="chips2">${['Does she fit my job?', 'What has she built?', 'Can I hire her?'].map((q) => `<button type="button">${q}</button>`).join('')}</p>
    </div>
    <a class="exam" href="/projects/nyx/">${dots(exam.replace(/r/g, '.').replace(/a/g, 'o').replace(/w/g, 'x'), 19)}<p>Her last exam: ${exam.length} questions she had never seen. ${count('r')} right, ${count('a')} where she asked back, <span class="red">${count('w')} wrong</span>.</p></a>
  </section>

  <section class="part" aria-labelledby="alsoh">
    <h2 id="alsoh">When I'm not breaking things</h2>
    <div class="also2">
      <a href="/community/"><h3>I bring people together</h3><p>I started a student group with zero members. Now we do something every month, and I get up and talk, too.</p></a>
      <a href="/writing/"><h3>I write it down</h3><p>Articles, and lab notes you can read in two minutes. With what went wrong, not only what worked.</p></a>
      <a href="/resume/"><h3>I'm looking for an internship</h3><p>3 to 6 months, from May or June 2027. ML infrastructure, LLM serving or AI security.</p></a>
    </div>
  </section>

  <footer class="part last">
    <h2>Got something I could break?</h2>
    <p class="acts"><a class="btn big" href="mailto:nehasharma.byte@gmail.com">Write to me</a><a class="btn big ghost" href="https://app.cal.com/neha-mvyelq" target="_blank" rel="noopener">Book a call ↗</a></p>
    <p class="links"><a href="https://github.com/NehaSama4833" target="_blank" rel="noopener">GitHub</a><a href="https://www.linkedin.com/in/neha-sharma-b08737316" target="_blank" rel="noopener">LinkedIn</a><a href="https://x.com/Nehaa_4833" target="_blank" rel="noopener">X</a><a class="ctr" data-id="socials" href="/socials/">All my links</a><a href="/security/">Security</a></p>
    ${synced && checked ? `<p class="self"><a href="/writing/">This site rebuilt itself on ${synced} and checked ${checked} of its own numbers against my code. All true.</a></p>` : ''}
  </footer>`;

  const rate = document.getElementById('rate') as HTMLInputElement, people = [...box.querySelectorAll<HTMLElement>('.people i')], put = (id: string, text: string): void => { document.getElementById(id)!.textContent = text; };
  const line = (n: number): void => {
    people.forEach((p, i) => { p.classList.toggle('on', i < n); });
    put('lineup', n < 1 ? 'nobody has to wait' : `${n} still waiting after 12 seconds. The test sees none of them`);
  };
  line(Math.round(overload(12).waiting));
  rate.addEventListener('input', () => {
    const r = +rate.value, { truth, closed, waiting } = overload(r), off = truth / closed;
    put('raten', String(r)); put('says', `${seconds(closed)} s`); put('really', `${seconds(truth)} s`); line(Math.min(CROWD, Math.round(waiting)));
    rate.setAttribute('aria-valuetext', `${r} people a second`);
    put('turnt', off < 1.2 ? 'Plenty of room, so both agree. This is why nobody notices.' : off < 2.6 ? 'It can help about 4.6 people a second. The line starts here, and so does the lie.' : `The test is off by ${Math.round(off)} times.`);
  });

  const ask = (q: string): void => { if (q.trim()) (window as unknown as { nyxAsk: (q: string) => void }).nyxAsk(q.trim()); };
  const input = document.getElementById('homeq') as HTMLInputElement;
  document.getElementById('homeask')!.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); input.value = ''; });
  box.querySelector('.chips2')!.addEventListener('click', (e) => { const b = (e.target as Element).closest('button'); if (b) ask(b.textContent!); });
}
