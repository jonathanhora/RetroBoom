/* Retro Boom — caixa 3D guiada pelo scroll.
   Script comum que importa o Three.js da CDN: funciona com dois cliques no index.html e em servidor. */
(async () => {
const CDN = 'https://cdn.jsdelivr.net/npm/three@0.169.0/';
const loadMsg = document.getElementById('load');
let THREE, RoundedBoxGeometry, RoomEnvironment;
try {
  THREE = await import(CDN + 'build/three.module.min.js');
  ({ RoundedBoxGeometry } = await import(CDN + 'examples/jsm/geometries/RoundedBoxGeometry.js'));
  ({ RoomEnvironment } = await import(CDN + 'examples/jsm/environments/RoomEnvironment.js'));
} catch (err) {
  if (loadMsg) loadMsg.textContent = 'Sem conexão para o 3D';
  setTimeout(() => document.getElementById('boot').classList.add('done'), 2500);
  console.error(err);
  return;
}
const $ = (s) => document.querySelector(s);
// sem palavra sozinha na última linha: a última palavra de cada texto fica presa à anterior
document.querySelectorAll('h1, h2, p, figcaption, dd').forEach((el) => {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let last = null, n;
  while ((n = w.nextNode())) if (n.data.trim()) last = n;
  if (last) last.data = last.data.replace(/\s+(\S+\s*)$/, ' $1');
});
const canvas = $('#c'), visor = $('#visor');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---------- cena ---------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const key = new THREE.DirectionalLight(0xffffff, 1.5);
key.position.set(3, 6, 4);
scene.add(key);
const fill = new THREE.DirectionalLight(0xd9d2ff, 0.5);
fill.position.set(-4, 1, 2);
scene.add(fill);

/* ---------- texturas ---------- */
function fabricTex() {
  const s = 256, c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d');
  g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 2) for (let x = 0; x < s; x += 2) {
    const band = Math.floor(x / 16) % 2, d = band ? (x + y) : (x - y + 512);
    const v = 120 + ((Math.floor(d / 4) % 2) ? 70 : 0) + Math.random() * 45;
    g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 2, 2);
  }
  for (let i = 0; i < 900; i++) { const v = 90 + Math.random() * 60; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(Math.random() * s, Math.random() * s, 1, 1); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 4); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function iconTex(kind, col) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.strokeStyle = g.fillStyle = col; g.lineWidth = 11; g.lineCap = g.lineJoin = 'round';
  const tri = (pts) => { g.beginPath(); g.moveTo(...pts[0]); pts.slice(1).forEach((p) => g.lineTo(...p)); g.closePath(); g.fill(); };
  g.beginPath();
  if (kind === 'plus') { g.moveTo(64, 34); g.lineTo(64, 94); g.moveTo(34, 64); g.lineTo(94, 64); g.stroke(); }
  if (kind === 'minus') { g.moveTo(34, 64); g.lineTo(94, 64); g.stroke(); }
  if (kind === 'prev') { tri([[62, 40], [62, 88], [32, 64]]); tri([[96, 40], [96, 88], [66, 64]]); }
  if (kind === 'next') { tri([[32, 40], [32, 88], [62, 64]]); tri([[66, 40], [66, 88], [96, 64]]); }
  if (kind === 'play') { tri([[28, 38], [28, 90], [66, 64]]); g.lineWidth = 10; g.moveTo(82, 40); g.lineTo(82, 88); g.moveTo(100, 40); g.lineTo(100, 88); g.stroke(); }
  if (kind === 'mode') {
    g.lineWidth = 9; g.arc(64, 64, 28, Math.PI * 1.1, Math.PI * 1.85); g.stroke();
    g.beginPath(); g.arc(64, 64, 28, Math.PI * 0.1, Math.PI * 0.85); g.stroke();
    tri([[83, 28], [100, 46], [78, 50]]); tri([[45, 100], [28, 82], [50, 78]]);
  }
  if (kind === 'bt') { g.lineWidth = 9; g.moveTo(42, 44); g.lineTo(86, 84); g.lineTo(64, 104); g.lineTo(64, 24); g.lineTo(86, 44); g.lineTo(42, 84); g.stroke(); }
  if (kind === 'power') { g.lineWidth = 10; g.arc(64, 68, 30, Math.PI * 1.65, Math.PI * 1.35, false); g.stroke(); g.beginPath(); g.moveTo(64, 26); g.lineTo(64, 62); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* ---------- materiais (trocam com o acabamento) ---------- */
const fTex = fabricTex();
const M = {
  fabric: new THREE.MeshPhysicalMaterial({ map: fTex, bumpMap: fTex, bumpScale: 3, roughness: 0.95, sheen: 1, sheenRoughness: 0.6 }),
  band: new THREE.MeshPhysicalMaterial({ roughness: 0.38, metalness: 0.65, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
  cap: new THREE.MeshPhysicalMaterial({ roughness: 0.6, clearcoat: 0.15 }),
  pad: new THREE.MeshPhysicalMaterial({ roughness: 0.45, clearcoat: 0.4 }),
  ring: new THREE.MeshStandardMaterial({ color: 0xc9c9d1, roughness: 0.32, metalness: 0.9 }),
  foot: new THREE.MeshStandardMaterial({ color: 0x232228, roughness: 0.85 }),
  lav: new THREE.MeshPhysicalMaterial({ color: 0xb8aee6, roughness: 0.3, clearcoat: 0.9 }),
  pur: new THREE.MeshPhysicalMaterial({ color: 0x4b3a96, roughness: 0.3, clearcoat: 0.9 }),
  led: new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffffff, emissiveIntensity: 0 })
};
const SNES = [0xb8aee6, 0xb8aee6, 0x4b3a96, 0x4b3a96], SNES_IC = [0x2a2440, 0x2a2440, 0xece9f3, 0xece9f3];
const CORES = [0x2f5fd0, 0x2f9e4f, 0xd8343a, 0xf0c419], CORES_IC = [0xffffff, 0xffffff, 0xffffff, 0x3a2f00];
const FINISH = [
  { name: 'Clássico', fabric: 0x4a3496, sheen: 0x9d8fe0, band: 0xd4d3d8, cap: 0x3a3940, pad: 0x2a292f, btn: SNES, ic: SNES_IC },
  { name: 'Noturno', fabric: 0x3a3360, sheen: 0x8f7fe0, band: 0x34323b, cap: 0x1c1b20, pad: 0x121115, btn: SNES, ic: SNES_IC },
  { name: 'Lilás', fabric: 0xb3a6ea, sheen: 0xffffff, band: 0xeeecf3, cap: 0x4b3a96, pad: 0x2f2468, btn: SNES, ic: SNES_IC },
  { name: 'Quatro Cores', fabric: 0xa9a7b0, sheen: 0xffffff, band: 0xd8d7dc, cap: 0x45444c, pad: 0x2a292f, btn: CORES, ic: CORES_IC },
  { name: 'Turbo', fabric: 0x2c2b31, sheen: 0x8a8894, band: 0xc9c8ce, cap: 0x5a5961, pad: 0x26252b, btn: CORES, ic: CORES_IC }
];
let finish = 0;
function applyFinish(i) {
  finish = (i + FINISH.length) % FINISH.length;
  const f = FINISH[finish];
  M.fabric.color.setHex(f.fabric); M.fabric.sheenColor.setHex(f.sheen);
  M.band.color.setHex(f.band); M.cap.color.setHex(f.cap); M.pad.color.setHex(f.pad);
  btnMats.forEach((m, i) => m.color.setHex(f.btn[i])); icMats.forEach((m, i) => m.color.setHex(f.ic[i]));
  document.querySelectorAll('.sw button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.c === finish)));
  f.btn.forEach((c, i) => document.documentElement.style.setProperty('--btn-' + 'abcd'[i], '#' + c.toString(16).padStart(6, '0')));
}

/* ---------- modelo: cilindro ---------- */
const root = new THREE.Group(); scene.add(root);
const speaker = new THREE.Group(); root.add(speaker);
const clickable = [];
const R = 1, TOP = 1.28, SPLIT = 0.5, BOT = -1.32;

// tecido 360° (perfil com canto arredondado embaixo)
const FB = BOT + 0.16;
const fabric = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(R, FB), new THREE.Vector2(R, SPLIT)], 128), M.fabric);
speaker.add(fabric);
// base escura com canto arredondado
const lp = [new THREE.Vector2(0.86, BOT)];
for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; lp.push(new THREE.Vector2(R - 0.1 + Math.sin(a) * 0.1, BOT + 0.1 - Math.cos(a) * 0.1)); }
lp.push(new THREE.Vector2(R, FB));
speaker.add(new THREE.Mesh(new THREE.LatheGeometry(lp, 128), M.foot));

// faixa de plástico com borda superior arredondada
const bp = [new THREE.Vector2(R, SPLIT)];
for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; bp.push(new THREE.Vector2(R - 0.06 + Math.cos(a) * 0.06, TOP - 0.06 + Math.sin(a) * 0.06)); }
bp.push(new THREE.Vector2(0.9, TOP));
speaker.add(new THREE.Mesh(new THREE.LatheGeometry(bp, 128), M.band));

// tampa escura, anel prateado e pé de borracha
const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.03, 96), M.cap);
cap.position.y = TOP + 0.005; speaker.add(cap);
const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.004, 0.022, 16, 128), M.ring);
ring.rotation.x = Math.PI / 2; ring.position.y = SPLIT; speaker.add(ring);
const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.02, 96), M.foot);
foot.position.y = BOT; speaker.add(foot);

// helpers dos controles
const CAPY = TOP + 0.02;
function icon(parent, kind, col, size, y) {
  const mat = new THREE.MeshStandardMaterial({ map: iconTex(kind, '#ffffff'), color: new THREE.Color(col), transparent: true, roughness: 0.6, depthWrite: false });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  p.rotation.x = -Math.PI / 2; p.position.y = y; parent.add(p);
  return mat;
}
function hit(mesh, act, h) { mesh.userData = { act, rest: mesh.position.y, h }; clickable.push(mesh); }

// direcional: volume + / volume − / faixa anterior / próxima
const DX = -0.42, ARM = 0.22, LEN = 0.24, OFF = 0.23, PH = 0.08;
const arms = [
  { x: 0, z: -OFF, w: ARM, d: LEN, act: 'up', ic: 'plus' },
  { x: 0, z: OFF, w: ARM, d: LEN, act: 'down', ic: 'minus' },
  { x: -OFF, z: 0, w: LEN, d: ARM, act: 'left', ic: 'prev' },
  { x: OFF, z: 0, w: LEN, d: ARM, act: 'right', ic: 'next' }
];
for (const a of arms) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(a.w, PH, a.d, 3, 0.035), M.pad);
  m.position.set(DX + a.x, CAPY + PH / 2, a.z);
  icon(m, a.ic, '#8d8a96', 0.13, PH / 2 + 0.002);
  speaker.add(m); hit(m, a.act);
}
const hub = new THREE.Mesh(new RoundedBoxGeometry(ARM, PH, ARM, 3, 0.03), M.pad);
hub.position.set(DX, CAPY + PH / 2, 0); speaker.add(hub);
const dimple = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 12, 0, Math.PI * 2, 0, 0.6), M.cap);
dimple.position.set(DX, CAPY + PH + 0.04, 0); dimple.scale.y = -1; speaker.add(dimple);

// 4 botões em losango: play/pausa, modo, Bluetooth, liga/desliga
const BX = 0.44, SP = 0.22, BR = 0.115, BH = 0.05;
const btnMats = [], icMats = [];
const btns = [
  { x: 0, z: -SP, mat: M.lav, act: 'play', ic: 'play', col: '#2a2440' },
  { x: -SP, z: 0, mat: M.lav, act: 'mode', ic: 'mode', col: '#2a2440' },
  { x: SP, z: 0, mat: M.pur, act: 'bt', ic: 'bt', col: '#ece9f3' },
  { x: 0, z: SP, mat: M.pur, act: 'power', ic: 'power', col: '#ece9f3' }
];
for (const b of btns) {
  const bm = b.mat.clone(); btnMats.push(bm);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(BR, BR + 0.008, BH, 40), bm);
  m.position.set(BX + b.x, CAPY + BH / 2, b.z);
  const TH = 0.5, RS = BR / Math.sin(TH);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(RS, 40, 8, 0, Math.PI * 2, 0, TH), bm);
  dome.position.y = BH / 2 - RS * Math.cos(TH); m.add(dome);
  icMats.push(icon(m, b.ic, b.col, 0.14, BH / 2 + RS * (1 - Math.cos(TH)) + 0.002));
  speaker.add(m); hit(m, b.act);
}
const led = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 8), M.led);
led.position.set(BX + SP + 0.2, CAPY + 0.008, -0.1); speaker.add(led);

// sombra de contato
const sc = document.createElement('canvas'); sc.width = sc.height = 256;
const sg = sc.getContext('2d'); const grd = sg.createRadialGradient(128, 128, 10, 128, 128, 128);
grd.addColorStop(0, 'rgba(20,16,40,.5)'); grd.addColorStop(1, 'rgba(20,16,40,0)');
sg.fillStyle = grd; sg.fillRect(0, 0, 256, 256);
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = BOT - 0.18; speaker.add(shadow);

/* ---------- áudio chiptune (melodia original) ---------- */
let ac = null, master = null, playing = false, startAt = 0, nextStep = 0, track = 0, vol = 6, timer = 0, lastStep = -1;
let power = true, mode = 0, bt = 'Conectado', btTimer = 0;
const MODES = [
  { name: 'Música', lead: 'square', bass: 0.9 },
  { name: 'Jogo', lead: 'sawtooth', bass: 0.7 }
];
const TRACKS = [
  { bpm: 138, lead: [72,0,76,79,84,0,79,76,74,0,77,81,86,0,81,77,76,0,79,83,88,0,83,79,77,79,81,83,84,0,0,0],
    bass: [48,0,48,0,48,0,48,0,50,0,50,0,50,0,50,0,52,0,52,0,52,0,52,0,53,0,53,0,55,0,55,0] },
  { bpm: 120, lead: [69,72,76,72,69,72,76,79,77,74,71,74,77,74,71,67,72,76,79,76,72,76,79,84,83,79,76,79,81,0,0,0],
    bass: [45,0,45,0,45,0,45,0,43,0,43,0,43,0,43,0,48,0,48,0,48,0,48,0,40,0,44,0,45,0,45,0] },
  { bpm: 150, lead: [76,0,76,0,72,76,0,79,0,0,0,0,67,0,0,0,72,0,0,67,0,0,64,0,0,69,0,71,0,70,69,0],
    bass: [48,0,0,48,0,0,48,0,55,0,0,55,0,0,43,0,48,0,0,48,0,0,45,0,41,0,0,43,0,0,43,0] }
];
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
function audio() {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.connect(ac.destination); }
  if (ac.state === 'suspended') ac.resume();
  master.gain.value = vol / 10 * 0.2;
  return ac;
}
function tone(n, t, d, type, g) {
  const o = ac.createOscillator(), e = ac.createGain();
  o.type = type; o.frequency.value = hz(n);
  e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(e); e.connect(master); o.start(t); o.stop(t + d + 0.02);
}
const stepDur = () => 60 / TRACKS[track].bpm / 2;
function schedule() {
  const T = TRACKS[track], sd = stepDur(), md = MODES[mode];
  while (startAt + nextStep * sd < ac.currentTime + 0.12) {
    const t = startAt + nextStep * sd, i = nextStep % 32;
    if (T.lead[i]) tone(T.lead[i], t, sd * 0.9, md.lead, md.lead === 'sawtooth' ? 0.3 : 0.5);
    if (T.bass[i]) tone(T.bass[i], t, sd * 1.8, 'triangle', md.bass);
    nextStep++;
  }
}
function play() {
  if (!power) { action('power'); }
  try { audio(); } catch (e) { visor.textContent = 'O áudio não funciona neste navegador'; return; }
  playing = true; startAt = ac.currentTime + 0.05; nextStep = 0; lastStep = -1;
  clearInterval(timer); timer = setInterval(schedule, 25); schedule(); updateLcd();
}
function pause() { playing = false; clearInterval(timer); updateLcd(); }
function blip(n) { try { audio(); tone(n, ac.currentTime, 0.07, 'square', 0.35); } catch (e) {} }
function updateLcd() {
  visor.textContent = !power ? 'Desligada'
    : `${playing ? 'Tocando' : 'Pausada'}, faixa ${track + 1}, volume ${vol}, modo ${MODES[mode].name}${bt === 'Conectado' ? '' : ', pareando o Bluetooth'}`;
  $('#demoTxt').textContent = playing ? 'Pause' : 'Play';
  $('#demoIco').setAttribute('d', playing ? 'M8 5v14M16 5v14' : 'M7 5l12 7-12 7z');
  $('#demoBtn').setAttribute('aria-pressed', String(playing));
}
function action(act) {
  if (act === 'power') {
    power = !power; blip(power ? 72 : 60);
    if (!power) { pause(); } updateLcd(); return;
  }
  if (!power) { visor.textContent = 'Desligada. Aperte o botão de energia'; return; }
  if (act === 'play') { playing ? pause() : play(); return; }
  if (act === 'mode') { mode = (mode + 1) % MODES.length; blip(79); updateLcd(); return; }
  if (act === 'bt') {
    bt = 'Pareando…'; blip(88); updateLcd(); clearTimeout(btTimer);
    btTimer = setTimeout(() => { bt = 'Conectado'; blip(91); updateLcd(); }, 2000); return;
  }
  if (act === 'up' || act === 'down') { vol = Math.max(0, Math.min(10, vol + (act === 'up' ? 1 : -1))); if (master) master.gain.value = vol / 10 * 0.2; blip(act === 'up' ? 84 : 72); updateLcd(); return; }
  if (act === 'left' || act === 'right') {
    track = (track + (act === 'right' ? 1 : TRACKS.length - 1)) % TRACKS.length; blip(81);
    if (playing) play(); else updateLcd();
  }
}


/* ---------- base de carregamento ---------- */
const dock = new THREE.Group();
const dockBody = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.12, 0.14, 96), new THREE.MeshPhysicalMaterial({ color: 0x2a2930, roughness: 0.5, clearcoat: 0.3 }));
const dockGlow = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.012, 8, 128), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xb8aee6, emissiveIntensity: 0 }));
dockGlow.rotation.x = Math.PI / 2; dockGlow.position.y = -0.03;
dock.add(dockBody, dockGlow); dock.position.y = BOT - 0.1; speaker.add(dock);

/* ---------- poses por seção ----------
   x: fração da meia-largura da tela (+ direita), y: fração da meia-altura (+ cima),
   s: escala, tilt: inclinação para mostrar o topo, spin: giro, dock: 0 a 1 */
const DESK = {
  hero:      { x: 0.42, y: -0.04, s: 0.9, tilt: 0.42, spin: -0.35, dock: 0 },
  controles: { x: 0, y: -0.4, s: 0.95, tilt: 1.12, spin: 0, dock: 0 },
  som:       { x: 0.42, y: 0, s: 1, tilt: 0.2, spin: Math.PI * 2 - 0.35, dock: 0 },
  jogo:      { x: -0.42, y: 0, s: 0.95, tilt: 0.38, spin: Math.PI * 2 + 0.5, dock: 0 },
  bateria:   { x: 0.42, y: 0.04, s: 0.92, tilt: 0.36, spin: Math.PI * 2 - 0.35, dock: 1 },
  casa:      { x: 0, y: -0.12, s: 0.78, tilt: 0.4, spin: Math.PI * 4 - 0.35, dock: 0 },
  cores:     { x: 0.42, y: -0.02, s: 0.9, tilt: 0.42, spin: Math.PI * 4 - 0.35, dock: 0 },
  ficha:     { x: 0.5, y: 0, s: 0.75, tilt: 0.5, spin: Math.PI * 4 + 0.3, dock: 0 },
  prevenda:  { x: -0.42, y: 0, s: 1, tilt: 0.45, spin: Math.PI * 4 - 0.35, dock: 0 }
};
const MOB = {};
for (const k in DESK) MOB[k] = { ...DESK[k], x: 0, y: k === 'casa' || k === 'ficha' ? 2.4 : k === 'cores' ? 0.36 : 0.42, s: innerWidth < 370 ? 0.5 : 0.58 };
const ORDER = Object.keys(DESK);
const pose = { ...DESK.hero };
const intro = { s: 0, y: 0 };
// troca ficha ↔ pré-venda: a caixa sai por um lado e entra pelo outro, presa à pré-venda,
// para não passar por cima da tabela da ficha
const hop = { x: 0 }; let anchor = false, hopTl;

gsap.registerPlugin(ScrollTrigger);
// a barra de endereço do celular muda a altura da tela; sem isso as posições recalculam e a caixa pula
ScrollTrigger.config({ ignoreMobileResize: true });
/* ---------- galeria (criada antes das poses, porque o pin muda a posição das seções seguintes) ----------
   no desktop a seção fica presa, a caixa fica no centro e as fotos sobem em volta dela */
gsap.matchMedia().add('(min-width: 861px)', () => {
  const cols = [...document.querySelectorAll('#casa .col')], sec = $('#casa'), stick = $('#casa .g-stick');
  // a seção é alta e o conteúdo fica grudado com CSS; aqui só ligamos a subida das fotos ao scroll dentro dela
  const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true } });
  // as duas colunas sobem em velocidades um pouco diferentes: parallax
  cols.forEach((c, i) => tl.fromTo(c, { y: () => stick.clientHeight }, { y: () => -c.offsetHeight * (i ? 0.95 : 1), ease: 'none' }, 0));
  return () => tl.scrollTrigger && tl.scrollTrigger.kill();
});

gsap.matchMedia().add({ desk: '(min-width: 861px)', mob: '(max-width: 860px)' }, (ctx) => {
  const P = ctx.conditions.desk ? DESK : MOB;
  Object.assign(pose, P.hero);
  // a cada scroll, a seção que está de fato na linha de 75% da tela decide a pose da caixa.
  // Ler a posição real na tela (e não posições calculadas antes) mantém a caixa certa
  // mesmo com a galeria presa, scroll rápido ou subindo a página.
  let current = null;
  const pick = () => {
    const line = innerHeight * 0.75;
    let id = ORDER[0];
    // a última seção cujo topo já passou da linha: no rodapé continua valendo a pré-venda
    for (const k of ORDER) { if (document.getElementById(k).getBoundingClientRect().top <= line) id = k; }
    if (id === current) return;
    const prev = current; current = id;
    const toPv = id === 'prevenda';
    if (ctx.conditions.desk && !reduce && prev && toPv !== (prev === 'prevenda')) {
      const dir = toPv ? 1 : -1;
      if (hopTl) hopTl.kill();
      hopTl = gsap.timeline()
        .to(hop, { x: 2.2 * dir, duration: 0.35, ease: 'power2.in' })
        .add(() => { gsap.killTweensOf(pose); Object.assign(pose, P[current]); anchor = current === 'prevenda'; hop.x = -2.2 * dir; })
        .to(hop, { x: 0, duration: 0.6, ease: 'power3.out' });
      return;
    }
    anchor = ctx.conditions.desk && toPv;
    gsap.to(pose, { ...P[id], duration: reduce ? 0 : 0.75, ease: 'power3.out', overwrite: 'auto' });
  };
  addEventListener('scroll', pick, { passive: true }); addEventListener('resize', pick);
  ScrollTrigger.addEventListener('refresh', pick); pick();
  return () => { removeEventListener('scroll', pick); removeEventListener('resize', pick); ScrollTrigger.removeEventListener('refresh', pick); };
});
// nav transparente enquanto a hero está na tela
const heroEl = $('#hero');
// sobre a hero o menu fica claro; transparente só no topo, escuro quando o título passa por baixo dele
const navState = () => {
  document.body.classList.toggle('at-top', scrollY < heroEl.offsetHeight - 160);
  document.body.classList.toggle('scrolled', scrollY > 24);
};
addEventListener('scroll', navState, { passive: true }); navState();
// a seção Jogo deixa a página no escuro
ScrollTrigger.create({ trigger: '#jogo', start: 'top 55%', end: 'bottom 45%', onToggle: (s) => document.documentElement.classList.toggle('night', s.isActive) });

if (!reduce) {
  // uma entrada só: a caixa sobe e o título acompanha
  // a entrada anima um deslocamento próprio, para não brigar com as poses do scroll
  gsap.from(intro, { s: -0.12, y: -0.12, duration: 1.4, ease: 'expo.out' });
  gsap.from('#hero h1', { y: 16, opacity: 0, duration: 0.9, ease: 'expo.out', delay: 0.1 });
  gsap.from('#hero .lead, #hero .ctas, #hero .hint', { y: 10, opacity: 0, duration: 0.8, ease: 'expo.out', delay: 0.25 });
  // as horas contam quando a seção chega
  const h = { v: 0 };
  gsap.to(h, { v: 30, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '#bateria', start: 'top 60%' },
    onUpdate: () => { $('#horas').textContent = Math.round(h.v); } });
  // a barra de bateria enche em blocos, como num HUD
  gsap.from('.pbar i', { opacity: 0, duration: 0.01, stagger: 0.12, scrollTrigger: { trigger: '#bateria', start: 'top 60%' } });
}

/* ---------- notas em pixel saindo da caixa ---------- */
// nota escura no fundo claro e clara na seção Jogo, que é escura
const noteTex = (pal) => { const t = new THREE.CanvasTexture(RBPixel.sprite('nota', 1, pal)); t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t; };
const noteDark = noteTex({ N: '#3a2a7a', n: '#241a52' }), noteLight = noteTex();
const notes = [];
let pontos = 0;
function score(n) { pontos += n; const v = String(pontos).padStart(6, '0'); $('#pontos').textContent = v; }
function spawnNote() {
  if (reduce || notes.length > 24) return;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: document.documentElement.classList.contains('night') ? noteLight : noteDark, transparent: true, depthWrite: false }));
  sp.position.copy(root.localToWorld(new THREE.Vector3((Math.random() - 0.5) * 0.9, TOP + 0.35, 0)));
  sp.scale.set(0.22 * pose.s, 0.275 * pose.s, 1);
  sp.userData = { born: clock.elapsedTime, vx: (Math.random() - 0.5) * 0.006 };
  scene.add(sp); notes.push(sp); score(1);
}

/* ---------- interação ---------- */
const mouse = { x: 0, y: 0 }, ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9);
let hovered = null, focusAct = null, pulse = 0;
addEventListener('pointermove', (e) => {
  mouse.x = (e.clientX / innerWidth) * 2 - 1;
  mouse.y = (e.clientY / innerHeight) * 2 - 1;
  ndc.set(mouse.x, -mouse.y);
});
addEventListener('click', (e) => {
  if (e.target.closest('a, button, input, label, li, dl')) return;
  // raycast no próprio clique: no celular não existe hover antes do toque
  ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
  const hit = ray.intersectObjects(clickable, false)[0];
  if (hit) { hit.object.userData.t = 1; action(hit.object.userData.act); score(10); spawnNote(); }
});
document.querySelectorAll('.keys li').forEach((li) => {
  li.addEventListener('pointerenter', () => { focusAct = li.dataset.act; });
  li.addEventListener('pointerleave', () => { focusAct = null; });
  // teclado: Tab mostra a descrição e destaca o botão; Enter ou espaço aciona
  li.addEventListener('focus', () => { focusAct = li.dataset.act; });
  li.addEventListener('blur', () => { focusAct = null; });
  li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); action(li.dataset.act); } });
});
$('#demoBtn').addEventListener('click', () => (playing ? pause() : play()));
// trocar acabamento: a caixa sai pela direita, o cenário muda e ela volta com a nova cor
const swap = { x: 0, spin: 0 };
let swapTl = null, wanted = 0;
function pickFinish(i) {
  wanted = i; blip(79); score(5);
  document.querySelectorAll('.sw button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.c === i)));
  if (reduce) { applyFinish(i); RBPixel.stage.set(i); return; }
  if (swapTl && swapTl.isActive() && swap.x > 1.8) return; // já está fora da tela: a volta usa a escolha mais recente
  if (swapTl) swapTl.kill();
  swapTl = gsap.timeline()
    .to(swap, { x: 2.2, spin: 1.4, duration: 0.45, ease: 'power2.in' })
    .add(() => { applyFinish(wanted); RBPixel.stage.set(wanted); blip(91); })
    .to(swap, { x: 0, spin: 0, duration: 0.75, ease: 'power3.out' }, '+=0.45');
}
document.querySelectorAll('.sw button').forEach((b) => b.addEventListener('click', () => pickFinish(+b.dataset.c)));
// erro e sucesso no mesmo lugar, no tom da página, em vez do balão padrão do navegador
$('#f').addEventListener('submit', (e) => {
  e.preventDefault();
  const email = $('#email'), ok = $('#ok'), bad = !email.checkValidity();
  email.setAttribute('aria-invalid', String(bad));
  ok.classList.toggle('err', bad);
  ok.textContent = bad
    ? (email.value ? 'Esse e-mail parece incompleto. Use o formato nome@provedor.com.' : 'Digite seu e-mail para reservar.')
    : 'Reserva anotada. Esta página é uma demonstração, então nenhum e-mail foi enviado.';
  if (bad) email.focus();
});
$('#email').addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true' && e.target.checkValidity()) { e.target.removeAttribute('aria-invalid'); $('#ok').classList.remove('err'); $('#ok').textContent = ''; } });

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.position.set(0, 0, 9); camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

/* ---------- linhas dos nomes até os botões (só no desktop) ---------- */
const NS = 'http://www.w3.org/2000/svg', leaders = $('#leaders'), ctlSec = $('#controles');
const desk = matchMedia('(min-width: 861px)');
const callouts = [...document.querySelectorAll('.ctl .keys li')].map((li) => {
  const line = document.createElementNS(NS, 'line'), dot = document.createElementNS(NS, 'circle');
  dot.setAttribute('r', 4); leaders.append(line, dot);
  const act = li.dataset.act;
  const mesh = clickable.find((m) => m.userData.act === act);
  return { li, icon: li.querySelector('.kicon'), line, dot, mesh };
});
const wp = new THREE.Vector3();
// só a descrição do botão sob o mouse aparece, com a linha até ele
function drawLeaders() {
  const r = ctlSec.getBoundingClientRect();
  const on = desk.matches && r.top < innerHeight * 0.2 && r.bottom > innerHeight * 0.8;
  leaders.classList.toggle('on', on);
  const act = on ? (hovered ? hovered.userData.act : focusAct) : null;
  for (const c of callouts) {
    const show = c.li.dataset.act === act;
    c.li.classList.toggle('show', show);
    c.line.style.display = c.dot.style.display = show ? '' : 'none';
    if (!show) continue;
    c.mesh.getWorldPosition(wp).project(camera);
    const bx = (wp.x + 1) / 2 * innerWidth, by = (1 - wp.y) / 2 * innerHeight;
    const ir = c.icon.getBoundingClientRect(), left = c.li.classList.contains('l');
    const ax = left ? ir.right + 6 : ir.left - 6, ay = ir.top + ir.height / 2;
    c.line.setAttribute('x1', ax); c.line.setAttribute('y1', ay); c.line.setAttribute('x2', bx); c.line.setAttribute('y2', by);
    c.dot.setAttribute('cx', bx); c.dot.setAttribute('cy', by);
  }
}

/* ---------- loop ---------- */
const clock = new THREE.Clock();
const footEl = $('.foot'), pvEl = $('#prevenda'), railEl = $('#rail');
let vis = 1;
const PAD = ['up', 'down', 'left', 'right'];
let rx = pose.tilt, ry = pose.spin;
function frame() {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;
  // amortecimento por tempo, não por quadro: igual em telas de 60 Hz e de 144 Hz
  const ease = 1 - Math.exp(-dt * 10), decay = (k) => Math.pow(k, dt * 60);
  // a caixa respeita a mesma grade de 1280 px do texto
  const halfH = Math.tan(THREE.MathUtils.degToRad(15)) * 9, halfW = halfH * camera.aspect * Math.min(1, 1280 / innerWidth);
  // pose do scroll + um pouco de mouse
  rx += (pose.tilt + mouse.y * 0.12 - rx) * ease;
  ry += (pose.spin + mouse.x * 0.3 - ry) * ease;
  root.rotation.set(rx, ry + swap.spin * Math.PI, 0);
  // quando o rodapé entra na tela, a caixa sobe junto com a página e fica parada na pré-venda,
  // em vez de ficar fixa e sumir atrás do rodapé
  // na pré-venda a caixa acompanha a seção ao entrar; no rodapé, sobe junto com a página
  const drop = anchor ? Math.max(0, pvEl.getBoundingClientRect().top) : 0;
  const lift = Math.max(0, innerHeight - footEl.getBoundingClientRect().top);
  canvas.style.transform = drop || lift ? `translateY(${drop - lift}px)` : '';
  root.position.set((pose.x + swap.x + hop.x) * halfW, (pose.y + intro.y) * halfH, 0);
  // no celular a caixa some enquanto as fotos de "Na casa" estão na tela, para não ficar por cima delas
  const rr = railEl.getBoundingClientRect();
  const hideM = innerWidth <= 860 && rr.bottom > 64 && rr.top < innerHeight;
  vis += ((hideM ? 0 : 1) - vis) * ease;
  root.scale.setScalar((pose.s + intro.s) * Math.max(vis, 0.001));
  dock.visible = pose.dock > 0.01;
  dock.scale.setScalar(Math.max(pose.dock, 0.01));
  dockGlow.material.emissiveIntensity = pose.dock > 0.95 ? 1.2 : 0;
  speaker.position.y = pose.dock * 0.12;

  // batida: o tecido pulsa no tempo da música
  if (playing && ac) {
    const s = Math.floor((ac.currentTime - startAt) / stepDur());
    if (s !== lastStep && s >= 0) { lastStep = s; const T = TRACKS[track]; if (T.bass[s % 32]) pulse = 1; else if (T.lead[s % 32]) pulse = Math.max(pulse, 0.5); if (T.lead[s % 32] && s % 4 === 0) spawnNote(); }
  }
  pulse *= decay(0.86);
  const k = 1 + pulse * 0.018;
  fabric.scale.set(k, 1, k);

  M.led.emissiveIntensity = !power ? 0 : bt === 'Pareando…' ? (Math.sin(t * 14) > 0 ? 3 : 0.2) : 1.6;
  M.led.emissive.setHex(bt === 'Pareando…' ? 0x8fb6ff : 0xffffff);

  // botões: hover, clique e destaque vindo da lista
  // o hover testa os botões na posição de repouso: se testasse o botão já levantado,
  // ele sairia de baixo do mouse na borda e ficaria subindo e descendo
  for (const m of clickable) { m.position.y = m.userData.rest; m.updateMatrixWorld(); }
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(clickable, false)[0];
  const ho = hit ? hit.object : null;
  if (ho !== hovered) { hovered = ho; document.body.style.cursor = ho ? 'pointer' : ''; }
  for (const m of clickable) {
    const d = m.userData; d.t = (d.t || 0) * decay(0.82);
    const lit = focusAct === d.act;
    m.position.y = d.rest + (m === hovered ? 0.012 : 0) + (lit ? 0.03 + Math.sin(t * 6) * 0.01 : 0) - d.t * 0.04;
  }
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i], age = t - n.userData.born;
    n.position.y += 0.72 * dt; n.position.x += (n.userData.vx + Math.sin(t * 4 + i) * 0.002) * dt * 60;
    n.material.opacity = Math.max(0, 1 - age / 1.8);
    if (age > 1.8) { scene.remove(n); n.material.dispose(); notes.splice(i, 1); }
  }
  renderer.render(scene, camera);
  drawLeaders();
}
applyFinish(0);
updateLcd();
document.getElementById('boot').classList.add('done');
frame();
// recalcula tudo depois que as fotos têm tamanho real
addEventListener('load', () => ScrollTrigger.refresh());
})();
