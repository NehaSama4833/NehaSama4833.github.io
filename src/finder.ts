// Ctrl K (or "/"): a small search box over everything. What it finds comes from find.ts.
// If nothing fits, Nyx can have a go at it.
import { type Entry, find } from './find.ts';
import { PAGES } from './pages.ts';

type Do = { go: (view: string | null, item: string | null) => void; job: () => void; ask: (question: string) => void; night: () => void };

export function finder(site: Do) {
  const box = document.getElementById('find') as HTMLDialogElement, input = document.getElementById('findin') as HTMLInputElement, list = document.getElementById('findlist')!;
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  let shown: Entry[] = [], at = 0;
  if (mac) document.querySelectorAll('.findbtn kbd').forEach((k) => { k.textContent = '⌘K'; });

  function mark(to: number) {
    at = shown.length ? (to + shown.length) % shown.length : 0;
    [...list.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === at)));
    if (shown.length) { input.setAttribute('aria-activedescendant', `find${at}`); list.children[at]!.scrollIntoView({ block: 'nearest' }); }
  }
  function show() {
    const q = input.value.trim();
    shown = find(q);
    if (q) shown.push({ label: `Ask Nyx: ${q}`, hint: 'my robot, she runs in your browser', words: q, act: 'ask' });
    list.replaceChildren(...shown.map(({ label, hint, url }, i) => {
      const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span');
      li.id = `find${i}`; li.setAttribute('role', 'option'); b.textContent = label + (url?.startsWith('http') ? ' ↗' : ''); s.textContent = hint; li.append(b, s);
      return li;
    }));
    mark(0);
  }
  function run(e: Entry | undefined) {
    if (!e) return;
    const q = input.value.trim();
    box.close();
    if (e.path) { const p = PAGES.find((x) => x.path === e.path)!; site.go(p.view, p.item); }
    else if (e.url) { const a = document.createElement('a'); a.href = e.url; if (e.url.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; } else a.download = ''; a.click(); }
    else if (e.act === 'job') site.job();
    else if (e.act === 'ask') site.ask(q);
    else if (e.act === 'night') site.night();
  }
  function open() { if (box.open) return; input.value = ''; show(); box.showModal(); input.focus(); }

  input.addEventListener('input', show);
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); mark(at + (e.key === 'ArrowDown' ? 1 : -1)); }
    else if (e.key === 'Enter') { e.preventDefault(); run(shown[at]); }
    e.stopPropagation(); // Esc closes the search, not the page behind it
  });
  list.addEventListener('pointermove', (e) => { const i = [...list.children].indexOf((e.target as Element).closest('li')!); if (i >= 0 && i !== at) mark(i); });
  list.addEventListener('click', (e) => run(shown[[...list.children].indexOf((e.target as Element).closest('li')!)]));
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); }); // a click next to it
  document.addEventListener('click', (e) => { if ((e.target as Element).closest?.('[data-find]')) open(); });
  addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as Element).tagName ?? '');
    if ((e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) || (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey)) { e.preventDefault(); open(); }
  });
}
