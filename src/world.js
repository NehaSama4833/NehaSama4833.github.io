// The home page: an ML system as an exploded view. Seven thin glass layers, one for each page of this site.
// Requests fall through them from top to bottom. Point at a layer and the stack opens there. The red switch breaks it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const SIZE = 4, THICK = .1, RED = '#ff4a2b', PX = 640;
// always the same "random" numbers, so the drawings on the glass never change
const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// What is etched into each layer, drawn on a 640 x 640 sheet. i: ink, a: accent
export const LAYERS = [
  { id: 'projects', draw(g, i, a, r) { for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const hot = (x === 2 && y === 1) || (x === 3 && y === 3) || (x === 0 && y === 3), X = 62 + x * 106, Y = 62 + y * 106; g.strokeStyle = hot ? a : i; g.strokeRect(X, Y, 84, 84); if (hot) { g.fillStyle = a; g.globalAlpha = .28; g.fillRect(X, Y, 84, 84); g.globalAlpha = 1; } else if (r() < .6) { g.strokeRect(X + 26, Y + 26, 32, 32); } } } }, // blocks on a die
  { id: 'research', draw(g, i, a, r) { axes(g, i); for (let k = 0; k < 90; k++) { const x = 100 + r() * 460, y = 540 - (x - 80) * .75 - (r() - .5) * 190; dot(g, x, Math.max(70, Math.min(550, y)), k % 9 ? 5 : 8, k % 9 ? i : a); } g.strokeStyle = a; line(g, 100, 525, 560, 180); } }, // one point per run
  { id: 'resume', draw(g, i, a) { g.strokeStyle = i; g.strokeRect(150, 70, 340, 500); g.strokeStyle = a; g.strokeRect(185, 105, 84, 84); g.strokeStyle = i; [[300, 120, 440], [300, 150, 400], [185, 235, 450], [185, 270, 420], [185, 305, 455], [185, 340, 380], [185, 400, 450], [185, 435, 430], [185, 470, 455], [185, 505, 330]].forEach(([x, y, to]) => line(g, x, y, to, y)); } }, // one page
  { id: 'contact', draw(g, i, a) { for (let k = 0; k < 4; k++) { const y = 95 + k * 122; g.strokeStyle = i; g.strokeRect(330, y, 230, 84); for (let d = 0; d < 6; d++) line(g, 352 + d * 34, y + 22, 352 + d * 34, y + 62); g.strokeStyle = a; line(g, 70, y + 42, 318, y + 42); dot(g, 70, y + 42, 9, a); } } }, // four slots, like in plumbline
  { id: 'writing', draw(g, i, a, r) { axes(g, i); g.globalAlpha = .4; g.strokeStyle = i; for (let k = 1; k < 5; k++) line(g, 80, 560 - k * 98, 570, 560 - k * 98); g.globalAlpha = 1; g.strokeStyle = a; g.lineWidth = 7; g.beginPath(); for (let x = 0; x <= 48; x++) g.lineTo(82 + x * 10, 430 - 40 * Math.sin(x / 3.2) - r() * 46 - (x > 33 && x < 39 ? 190 : 0)); g.stroke(); } }, // the line someone has to watch
  { id: 'community', draw(g, i, a, r) { const p = Array.from({ length: 34 }, () => [70 + r() * 500, 70 + r() * 500]); g.strokeStyle = i; g.globalAlpha = .55; for (let k = 1; k < p.length; k++) { const [x, y] = p[k], near = p.slice(0, k).sort((u, v) => Math.hypot(u[0] - x, u[1] - y) - Math.hypot(v[0] - x, v[1] - y))[0]; line(g, x, y, near[0], near[1]); } g.globalAlpha = 1; p.forEach(([x, y], k) => dot(g, x, y, k ? 8 : 17, k ? i : a)); } }, // it grew from one
  { id: 'socials', draw(g, i, a, r) { for (let k = 0; k < 15; k++) { const y = 70 + k * 36; let x = 60; g.strokeStyle = k % 5 === 2 ? a : i; while (x < 580) { const w = 14 + r() * 90; line(g, x, y, Math.min(580, x + w), y); x += w + 12 + r() * 26; } } } }, // posts, one after the other
];
const SERVE = LAYERS.findIndex((l) => l.id === 'contact'); // the layer that gives up
const line = (g, x, y, X, Y) => { g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); };
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const axes = (g, i) => { g.strokeStyle = i; line(g, 80, 60, 80, 562); line(g, 78, 560, 575, 560); };

export function world({ canvas, links, reduce, onReady, onWait, onPoint }) {
  let r; try { r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return null; }
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(), all = new THREE.Group(), night = () => document.documentElement.classList.contains('dark'); scene.add(all);
  scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture;
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(-4, 9, 5); scene.add(sun);
  const slab = new RoundedBoxGeometry(SIZE, THICK, SIZE, 5, .05), sheet = new THREE.PlaneGeometry(SIZE * .97, SIZE * .97), rim = new THREE.BufferGeometry().setFromPoints(outline(SIZE / 2 - .015, .16));
  function outline(h, c) { const s = new THREE.Shape(); s.moveTo(-h + c, -h); s.lineTo(h - c, -h); s.quadraticCurveTo(h, -h, h, -h + c); s.lineTo(h, h - c); s.quadraticCurveTo(h, h, h - c, h); s.lineTo(-h + c, h); s.quadraticCurveTo(-h, h, -h, h - c); s.lineTo(-h, -h + c); s.quadraticCurveTo(-h, -h, -h + c, -h); return s.getPoints(10).map((p) => new THREE.Vector3(p.x, 0, p.y)); }

  const layers = LAYERS.map((l, n) => {
    const g = new THREE.Group(), cv = document.createElement('canvas'); cv.width = cv.height = PX; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const glass = new THREE.MeshPhysicalMaterial({ transparent: true, roughness: .16, metalness: 0, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: .9, depthWrite: false }), ink = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }), edge = new THREE.LineBasicMaterial({ transparent: true, toneMapped: false });
    const body = new THREE.Mesh(slab, glass), top = new THREE.Mesh(sheet, ink), line = new THREE.Line(rim, edge); top.rotation.x = -Math.PI / 2; top.position.y = THICK / 2 + .004; line.position.y = THICK / 2 + .006;
    [body, top, line].forEach((m, k) => { m.renderOrder = (LAYERS.length - n) * 10 + k; g.add(m); }); all.add(g);
    return { ...l, n, g, glass, ink, edge, cv, tex, y: 0, open: 0, link: links.find((a) => a.dataset.id === l.id) };
  });
  function paint() { // day: dark ink on milky glass. night: light on dark glass
    const dark = night(); for (const l of layers) { const g = l.cv.getContext('2d'); g.clearRect(0, 0, PX, PX); g.lineWidth = 4; g.lineCap = g.lineJoin = 'round'; l.draw(g, dark ? 'rgba(222,216,255,.8)' : 'rgba(27,30,70,.78)', RED, dice(l.n + 7)); l.tex.needsUpdate = true; l.glass.color.set(dark ? 0x2a2b57 : 0xfaf7ff); l.base = l.glass.color.clone(); l.shine = dark ? .1 : .34; l.glass.opacity = dark ? .66 : .6; l.edge.color.set(dark ? 0xb9a3ff : 0x1b1e46); l.edge.opacity = dark ? .75 : .55; }
    copper.color.set(dark ? 0x8f7bff : 0x5b45d8); copper.opacity = dark ? .5 : .42;
  }

  // ---- the board the stack sits on: tracks fan out from it to every side of the page, and small signals run in ----
  const board = new THREE.Group(), tracks = [], EDGE = SIZE / 2 + .1, FAR = 15, roll = dice(21), quads = { v: [], a: [] }; all.add(board);
  const fade = (x, z) => Math.max(0, 1 - Math.max(0, Math.hypot(x, z) - 2.6) / 11.5) ** 1.25;
  const strip = (x, z, X, Z, w) => { const l = Math.hypot(X - x, Z - z) || 1, nx = -(Z - z) / l * w, nz = (X - x) / l * w, a = fade(x, z), b = fade(X, Z), p = [[x + nx, z + nz, a], [x - nx, z - nz, a], [X + nx, Z + nz, b], [X - nx, Z - nz, b]]; for (const k of [0, 1, 2, 2, 1, 3]) { quads.v.push(p[k][0], 0, p[k][1]); quads.a.push(1, 1, 1, p[k][2]); } };
  const pad = (x, z, r) => { for (let k = 0; k < 14; k++) for (const [i, o] of [[k, r], [k + 1, r], [-1, 0]]) { quads.v.push(x + Math.cos(i / 7 * Math.PI) * o, 0, z + Math.sin(i / 7 * Math.PI) * o); quads.a.push(1, 1, 1, fade(x, z)); } };
  for (let s = 0; s < 4; s++) for (let i = -6; i <= 6; i++) { // 13 tracks a side: straight out, then 45 degrees, then straight again, so they never cross
    const o = i * .29, out = EDGE + .35 + Math.abs(i) * .17, slide = i * .62, end = roll() < .36 ? out + Math.abs(slide) + 1 + roll() * 4 : FAR, turn = ([a, b]) => (s === 0 ? [a, b] : s === 1 ? [-b, a] : s === 2 ? [-a, -b] : [b, -a]);
    const path = [[EDGE, o], [out, o], [out + Math.abs(slide), o + slide], [end, o + slide]].map(turn); path.slice(1).forEach((q, k) => strip(...path[k], ...q, .017)); if (end < FAR) pad(...path[3], .085); pad(...path[0], .05); tracks.push(path);
  }
  const wires = new THREE.BufferGeometry(); wires.setAttribute('position', new THREE.Float32BufferAttribute(quads.v, 3)); wires.setAttribute('color', new THREE.Float32BufferAttribute(quads.a, 4));
  const copper = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), sheet2 = new THREE.Mesh(wires, copper); sheet2.renderOrder = 1; board.add(sheet2);
  const RUN = 34, spark = new THREE.InstancedMesh(new THREE.BoxGeometry(.34, .012, .05), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false }), RUN), runs = Array.from({ length: RUN }, () => ({ t: tracks[Math.floor(roll() * tracks.length)], k: roll(), v: .9 + roll() * 1.1 })); spark.frustumCulled = false; spark.renderOrder = 2; board.add(spark);
  const flat = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), grow = new THREE.Vector3();
  function signals(dt) { // along its track, from the far end to the stack
    runs.forEach((s, i) => {
      const legs = s.t.slice(1).map((q, k) => Math.hypot(q[0] - s.t[k][0], q[1] - s.t[k][1])), len = legs.reduce((a, b) => a + b, 0); s.k += s.v * dt * (broken ? .35 : 1) / len; if (s.k > 1) { s.k = 0; s.t = tracks[Math.floor(Math.random() * tracks.length)]; }
      let left = (1 - s.k) * len, k = 0; while (k < 2 && left > legs[k]) left -= legs[k++]; const [x, z] = s.t[k], [X, Z] = s.t[k + 1], f = Math.min(1, left / (legs[k] || 1)), px = x + (X - x) * f, pz = z + (Z - z) * f, see = Math.min(1, fade(px, pz) * 1.5);
      board.updateMatrix(); m4.compose(pos.set(px, .01, pz), flat.setFromAxisAngle(Y, -Math.atan2(Z - z, X - x)), grow.set(see, 1, see)); spark.setMatrixAt(i, m4); spark.setColorAt(i, broken || i % 5 === 0 ? hot : ink);
    });
    spark.instanceMatrix.needsUpdate = true; spark.instanceColor.needsUpdate = true;
  }

  // ---- the requests: short strokes of light that fall through the stack ----
  const N = 70, dice1 = dice(3), rain = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.014, .26, 3, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), N), m4 = new THREE.Matrix4(), up = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), big = new THREE.Vector3(2.4, 1.25, 2.4), at = new THREE.Vector3(), ink = new THREE.Color(), hot = new THREE.Color(RED);
  rain.frustumCulled = false; rain.renderOrder = 200; all.add(rain);
  const drops = Array.from({ length: N }, (_, i) => ({ x: (dice1() - .5) * SIZE * .8, z: (dice1() - .5) * SIZE * .8, k: dice1(), v: .16 + dice1() * .1, wait: false, sx: -1.62 + (i % 10) * .36, sz: 1.6 - Math.floor(i / 10) * .53 }));
  let broken = 0, piled = 0, red = 0;
  function fall(dt) {
    const topY = layers[0].y + 1.1, low = layers.at(-1).y - .9, jam = layers[SERVE].y + THICK / 2 + .2; piled = 0; ink.set(night() ? 0xf4f0ff : 0x3a2fd0);
    drops.forEach((d, i) => {
      let y = topY - d.k * (topY - low); const before = y; if (!d.wait) { d.k += d.v * dt * (broken ? 1.5 : 1); y = topY - d.k * (topY - low); if (d.k > 1) { d.k = 0; } if (broken && before >= jam && y <= jam) d.wait = true; }
      if (d.wait) { piled++; d.k = (topY - jam) / (topY - low); at.set(d.sx, jam, d.sz); m4.compose(at, up, big); } else m4.compose(at.set(d.x, y, d.z), up, one);
      rain.setMatrixAt(i, m4); rain.setColorAt(i, d.wait || i % 6 === 0 ? hot : ink);
    });
    rain.instanceMatrix.needsUpdate = true; rain.instanceColor.needsUpdate = true;
  }

  paint(); new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // ---- where everything goes ----
  let sharp = 2, pace = 0, seen = 0, W = 0, H = 0, hover = -1, rest = 0, told = -1, awake = true, then = 0, first = true, enter = null; const aim = { x: 0, y: 0 }, soft = { x: 0, y: 0 }, p = new THREE.Vector3(), slot = document.getElementById('slot');
  let GAP = .66, WIDE = 1.35;
  const target = (n) => { const o = hover >= 0 ? hover : rest; let y = 0; for (let k = 0; k < n; k++) y -= k + 1 === Math.max(1, o) ? WIDE : GAP; return y + (GAP * 5 + WIDE) / 2; };
  function size() { // the stack always fits the empty space the page leaves for it
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return; slot.style.top = innerWidth <= 820 ? `${Math.round(document.querySelector('header').getBoundingClientRect().bottom + 10)}px` : ''; const b = slot.getBoundingClientRect(); r.setPixelRatio(Math.min(devicePixelRatio, sharp)); r.setSize(W, H, false);
    const wide = SIZE * Math.SQRT2 * 1.02, flat = SIZE * Math.SQRT2 * Math.sin(.52) + .5; let u = wide / b.width; // u: world units in one pixel
    GAP = Math.max(.6, Math.min(1.15, ((b.height * u - flat) / Math.cos(.52)) / 7)); WIDE = GAP * 2; u = Math.max(u, (flat + GAP * 7 * Math.cos(.52)) / b.height); // a tall, narrow phone gets more air between the layers
    cam.left = -(b.left + b.width / 2) * u; cam.right = cam.left + W * u; cam.top = (b.top + b.height / 2) * u; cam.bottom = cam.top - H * u; cam.near = -40; cam.far = 60; cam.updateProjectionMatrix(); board.position.y = -(GAP * 5 + WIDE) / 2 - .42;
  }
  const ro = new ResizeObserver(size); ro.observe(canvas); ro.observe(slot); ro.observe(document.querySelector('header')); size();
  function place() { // every name stands next to its layer, but never closer to the next one than a thumb needs
    const want = layers.map((l) => { p.set(SIZE / 2 - .05 - l.open * .22, l.y, SIZE / 2 - .05 + l.open * .22).applyMatrix4(all.matrixWorld).project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; }), ys = want.map(([, y]) => y);
    for (let n = 1; n < ys.length; n++) ys[n] = Math.max(ys[n], ys[n - 1] + 37);
    const back = Math.max(ys.reduce((s, y, n) => s + y - want[n][1], 0) / ys.length, ys.at(-1) + 90 - H);
    layers.forEach((l, n) => { const y = ys[n] - back; l.link.style.transform = `translate(${want[n][0].toFixed(1)}px,${y.toFixed(1)}px) translateY(-50%)`; l.link.style.setProperty('--dy', (want[n][1] - y).toFixed(1)); });
  }
  addEventListener('pointermove', (e) => { aim.x = e.clientX / innerWidth - .5; aim.y = e.clientY / innerHeight - .5; });
  links.forEach((a) => { const n = layers.findIndex((l) => l.link === a), on = () => { hover = rest = n; }, off = () => { hover = -1; }; a.addEventListener('pointerenter', on); a.addEventListener('focus', on); a.addEventListener('pointerleave', off); a.addEventListener('blur', off); });
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), hit = (e) => { const b = canvas.getBoundingClientRect(); ptr.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(ptr, cam); const h = ray.intersectObjects(layers.map((l) => l.g.children[0]), false)[0]; return h ? layers.findIndex((l) => l.g === h.object.parent) : -1; };
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const n = hit(e); hover = n; if (n >= 0) rest = n; canvas.style.cursor = n < 0 ? '' : 'pointer'; }); canvas.addEventListener('pointerleave', () => { hover = -1; }); canvas.addEventListener('click', (e) => { const n = hit(e); if (n >= 0) layers[n].link.click(); });

  // a weak computer gets a less sharp picture instead of a stuttering one
  function keepUp(ms) { pace += (ms - pace) / ++seen; if (seen < 40) return; if (pace > 30 && sharp > .75) { sharp = Math.max(.75, Math.min(sharp, devicePixelRatio) * .7); size(); } pace = seen = 0; }
  function frame(now) {
    requestAnimationFrame(frame); if (!awake || !W || now - then < 12) return; if (!first && now - then < 500) keepUp(now - then); const dt = Math.min(.1, (now - then) / 1000 || .016), still = reduce && !first, ease = reduce || first ? 1 : 1 - Math.exp(-dt * 7); then = now;
    if (broken) { broken += dt; onWait?.(Math.min(1, broken / 8), piled); } red += ((broken ? 1 : 0) - red) * ease;
    const focus = hover >= 0 ? hover : rest;
    layers.forEach((l, n) => { l.y += (target(n) - l.y) * ease; l.open += ((n === focus ? 1 : 0) - l.open) * ease; l.g.position.set(-l.open * .22, l.y, l.open * .22); l.ink.opacity = .5 + l.open * .5; l.link.classList.toggle('on', n === hover); l.glass.emissive.set(night() ? 0x6f62c9 : 0xffffff); l.glass.emissiveIntensity = l.shine; if (n === SERVE) { l.glass.color.copy(l.base).lerp(hot, red * .55); l.glass.emissive.lerp(hot, red); l.glass.emissiveIntensity = l.shine + red * (.12 + Math.sin(now / 200) * .1); } });
    if (hover !== told) { told = hover; onPoint?.(hover < 0 ? null : layers[hover].id); }
    if (!still) { fall(first ? 0 : dt); signals(first ? 0 : dt); } if (!reduce) { soft.x += (aim.x - soft.x) * .05; soft.y += (aim.y - soft.y) * .05; }
    all.rotation.y = Math.PI / 4 + soft.x * .16; const e = enter ? Math.min(1, (now - enter) / 600) : 0; cam.zoom = 1 + e * e * .5; cam.updateProjectionMatrix(); const tilt = .52 - soft.y * .1; cam.position.set(0, Math.sin(tilt) * 10, Math.cos(tilt) * 10); cam.lookAt(0, 0, 0);
    scene.updateMatrixWorld(); r.render(scene, cam); place(); if (first) { first = false; onReady?.(); }
  }
  requestAnimationFrame(frame);
  return {
    sleep(on) { awake = !on; if (!on) { enter = null; then = performance.now(); } },
    enter() { enter = performance.now(); },
    smash() { if (!broken) { broken = .001; hover = -1; rest = SERVE; } },
    heal() { broken = 0; drops.forEach((d) => { d.wait = false; }); },
    get broken() { return broken > 0; },
  };
}
