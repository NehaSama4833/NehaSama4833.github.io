// Nyx's body. She used to be a 3D model that kept every laptop busy. Now she is a puppet: photos of that model, cut into parts,
// and the browser only moves them. How the parts were made: each one was rendered alone, in the same place, in public/nyx/.
const PARTS: Record<string, [number, number, number, number]> = { base: [28.25, 88.7, 43.5, 10.8], armL: [25.5, 49.3, 8.88, 12.8], foreL: [24.88, 59.6, 9.75, 15.1], armR: [65.62, 49.3, 8.88, 12.8], foreR: [65.38, 59.6, 9.75, 15.1], body: [32.5, 42.8, 35, 35.1], head: [26.25, 4, 47.5, 39.5], halo: [32, -.2, 36, 11.7] };
type Mood = 'idle' | 'happy' | 'talk' | 'think';
declare global { interface Window { nyxMood?: (mood: Mood, ms?: number) => void; nyxChat?: (from: Element) => void; NP?: { pin?: number } } }

export function puppet(): void {
  const box = document.getElementById('nyx')!, hit = document.getElementById('nyxhit')!, part = (n: string) => { const [x, y, w, h] = PARTS[n]!; return `<img src="/nyx/${n}.webp" alt="" draggable="false" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%">`; };
  const arm = (s: 'L' | 'R', x: number) => `<div class="arm ${s}" style="transform-origin:${x}% 52.9%">${part(`arm${s}`)}<div class="fore" style="transform-origin:${x}% 62%">${part(`fore${s}`)}</div></div>`;
  const pup = document.createElement('div'); pup.className = 'pup'; pup.setAttribute('aria-hidden', 'true');
  pup.innerHTML = `${part('base')}<i class="beam"></i><div class="float">${arm('L', 29.9)}${part('body')}${arm('R', 70.1)}<div class="head">${part('head')}<div class="face"><b class="eye"></b><b class="eye"></b><b class="mouth"></b><svg viewBox="0 0 100 50"><path d="M14 27Q25 8 36 27M64 27Q75 8 86 27"/></svg></div></div><div class="halo">${part('halo')}</div></div><svg class="brolly" viewBox="0 0 150 190"><path class="cover" d="M6 52Q75-24 144 52Q131 43 109 52Q92 43 75 52Q58 43 41 52Q19 43 6 52Z"/><path d="M75 12V182Q75 188 69 187"/></svg>`;
  box.prepend(pup);
  let until = 0; const mood = (m: Mood, ms = 2200) => { box.dataset['mood'] = m; clearTimeout(until); if (m !== 'idle') until = window.setTimeout(() => { box.dataset['mood'] = 'idle'; }, ms); };
  mood('idle'); window.nyxMood = mood;
  let asked = false; addEventListener('pointermove', (e) => { if (asked) return; asked = true; requestAnimationFrame(() => { asked = false; pup.style.setProperty('--lx', (e.clientX / innerWidth * 2 - 1).toFixed(2)); pup.style.setProperty('--ly', (e.clientY / innerHeight * 2 - 1).toFixed(2)); }); }, { passive: true });
  // one click opens the chat; if she's been put somewhere, wait a moment in case it's the double-click that frees her
  let click = 0; box.addEventListener('click', () => { box.classList.remove('wave'); void box.offsetWidth; box.classList.add('wave'); mood('happy', 1600); clearTimeout(click); click = window.setTimeout(() => window.nyxChat?.(hit), window.NP?.pin ? 280 : 0); });
  box.addEventListener('dblclick', () => clearTimeout(click)); box.addEventListener('pointerenter', () => mood('happy', 1200));
}
