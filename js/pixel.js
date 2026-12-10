/* Retro Boom — pixel art 16 bits: sprites, céu animada da hero, estrelas da seção Jogo e tela de carregamento.
   Tudo desenhado em canvas de baixa resolução e ampliado com image-rendering: pixelated. */
(() => {
const PAL = {
  K: '#232229', d: '#111014', L: '#b8aee6', P: '#4b3a96', S: '#c9c8ce', s: '#9e9da5', w: '#ecebef',
  F: '#4a3496', f: '#3a2a7a', B: '#1c1b21', W: '#ffffff', N: '#f4f1ff', n: '#b8aee6', C: '#e9e4ff', c: '#c3b8f0'
};
// sprites originais da marca; '.' é transparente
const SPRITES = {
  caixa: [
    '..KKKKKKKK..',
    '.KKdKKKKLKK.',
    '.KdddKKLKPK.',
    '.KKdKKKKPKW.',
    '.SSSSSSSSSs.',
    '.SSSSSSSSSs.',
    '.wwwwwwwwww.',
    '.FfFFfFFfFf.',
    '.FFfFFfFFfF.',
    '.fFFfFFfFFf.',
    '.FfFFfFFfFf.',
    '.FFfFFfFFfF.',
    '.fFFfFFfFFf.',
    '.FfFFfFFfFf.',
    '.BBBBBBBBBB.',
    '..BBBBBBBB..'
  ],
  nota: [
    '....NN..',
    '....NNN.',
    '....N.NN',
    '....N..N',
    '....N...',
    '....N...',
    '.NNNN...',
    'NNNNN...',
    'NNNNn...',
    '.nnn....'
  ],
  nuvem: [
    '.....CCCC.......',
    '...CCCCCCCC.CC..',
    '..CCCCCCCCCCCCC.',
    'CCCCCCCCCCCCCCCC',
    'cccccccccccccccc',
    '.cccccccccccccc.'
  ]
};
function sprite(name, scale = 1, pal = PAL) {
  const rows = SPRITES[name], c = document.createElement('canvas');
  c.width = rows[0].length * scale; c.height = rows.length * scale;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = pal[ch] || PAL[ch]; g.fillRect(x * scale, y * scale, scale, scale); } }));
  return c;
}
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgb = (a) => `rgb(${a[0]},${a[1]},${a[2]})`;
// pseudo-aleatório fixo para a cena ficar igual a cada visita
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/* ---------- céu da hero: gradiente em faixas que muda devagar ---------- */
function sky(canvas) {
  const g = canvas.getContext('2d');
  const H = 180; let W = 320;
  // 60/30/10: o céu (60%) fica num índigo calmo, com o gradiente mudando pouco e devagar
  const A = ['#110d2a', '#151036', '#1a1442', '#1f184c', '#241c55', '#2a2160', '#2f2568', '#342a70'].map(hex);
  const Bp = ['#120c2c', '#170f3a', '#1d1347', '#231852', '#2a1d5c', '#302266', '#36276e', '#3b2c76'].map(hex);
  const BANDS = 18, HORIZON = 0.72;
  const stars = Array.from({ length: 36 }, () => [rnd(), rnd() * 0.5, rnd() * 6.28]);
  const cloud = sprite('nuvem');
  const clouds = [[0.1, 0.18, 6], [0.55, 0.3, 4], [0.85, 0.12, 8]];
  let mx = 0, my = 0;
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  function size() {
    W = Math.max(200, Math.round(H * canvas.clientWidth / Math.max(1, canvas.clientHeight)));
    canvas.width = W; canvas.height = H;
  }
  new ResizeObserver(size).observe(canvas); size();
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  // silhueta somando senos, em degraus de 2 px
  function ridge(base, amp, freq, color, shift) {
    g.fillStyle = color;
    for (let x = 0; x < W; x++) {
      const u = x + shift;
      const h = amp * (0.55 * Math.sin(u * freq) + 0.3 * Math.sin(u * freq * 2.7 + 1.3) + 0.15 * Math.sin(u * freq * 6.1 + 4));
      g.fillRect(x, base - Math.round((amp + h) / 2) * 2, 1, H);
    }
  }
  function draw(t) {
    if (visible) {
      const k = (Math.sin(t / 9000) + 1) / 2; // 0..1, ciclo de ~1 min
      const horizon = Math.round(H * HORIZON);
      // parallax no scroll: quanto mais longe a camada, mais devagar ela sobe com a página
      const sc = reduce ? 0 : Math.min(scrollY, canvas.clientHeight) * H / canvas.clientHeight;
      const py = (f, m) => Math.round(sc * f + my * m);
      // gradiente em faixas, com pontilhado nas emendas como nos jogos da época
      for (let b = 0; b < BANDS; b++) {
        const p = b / (BANDS - 1) * (A.length - 1), i = Math.min(A.length - 2, Math.floor(p)), f = p - i;
        const col = mix(mix(A[i], A[i + 1], f), mix(Bp[i], Bp[i + 1], f), k);
        const y0 = Math.round(b * horizon / BANDS), y1 = Math.round((b + 1) * horizon / BANDS);
        g.fillStyle = rgb(col); g.fillRect(0, y0, W, y1 - y0 + 1);
        if (b < BANDS - 1) {
          const p2 = (b + 1) / (BANDS - 1) * (A.length - 1), i2 = Math.min(A.length - 2, Math.floor(p2)), f2 = p2 - i2;
          g.fillStyle = rgb(mix(mix(A[i2], A[i2 + 1], f2), mix(Bp[i2], Bp[i2 + 1], f2), k));
          for (let x = (y1 % 2); x < W; x += 2) g.fillRect(x, y1 - 1, 1, 1);
        }
      }
      // estrelas piscando no alto
      for (const [sx, sy, ph] of stars) {
        const on = reduce ? 1 : Math.sin(t / 1400 + ph * 9);
        if (on > 0) { g.fillStyle = on > 0.85 ? '#d6cff5' : '#6d62a8'; g.fillRect(Math.floor(sx * W + mx * 2), Math.floor(sy * H) + py(0.7, 2), 1, 1); }
      }
      // lua pequena em lilás: um dos poucos pontos de acento
      const mX = Math.round(W * 0.56 + mx * 4), mY = Math.round(H * 0.2) + py(0.6, 3), R = 7;
      g.fillStyle = '#b8aee6';
      for (let y = -R; y <= R; y++) { const w = Math.round(Math.sqrt(R * R - y * y)); g.fillRect(mX - w, mY + y, w * 2, 1); }
      g.fillStyle = rgb(mix(A[1], Bp[1], k));
      for (let y = -R; y <= R; y++) { const w = Math.round(Math.sqrt(R * R - y * y)); g.fillRect(mX - w + 4, mY + y - 2, w * 2, 1); }
      // nuvens
      clouds.forEach(([cx, cy, sp]) => {
        const x = ((cx * W + (reduce ? 0 : t / 1000 * sp) + mx * 10) % (W + 40)) - 20;
        g.globalAlpha = 0.14; g.drawImage(cloud, Math.round(x), Math.round(cy * H) + py(0.5, 4)); g.globalAlpha = 1;
      });
      // montanhas longe e morros perto, com parallax do mouse
      const drift = reduce ? 0 : t / 400;
      ridge(horizon + 4 + py(0.3, 6), 30, 0.035, '#1d1745', drift * 0.4 + mx * 12);
      ridge(H - 20 + py(0.12, 10), 16, 0.06, '#171238', drift + mx * 28);
      g.fillStyle = '#130f30'; g.fillRect(0, H - 22 + py(0.12, 10), W, 32);
      g.fillStyle = '#1d1745'; for (let x = 0; x < W; x += 4) g.fillRect(x + (Math.floor(drift) % 4), H - 22 + py(0.12, 10), 2, 1);
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}

/* ---------- estrelas da seção Jogo ---------- */
function stars(canvas) {
  const g = canvas.getContext('2d');
  const pts = Array.from({ length: 90 }, () => [rnd(), rnd(), rnd() * 6.28, rnd() < 0.15]);
  function size() { canvas.width = Math.round(canvas.clientWidth / 4); canvas.height = Math.round(canvas.clientHeight / 4); }
  new ResizeObserver(size).observe(canvas); size();
  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  (function draw(t) {
    if (visible) {
      g.clearRect(0, 0, canvas.width, canvas.height);
      for (const [x, y, ph, big] of pts) {
        const a = reduce ? 1 : (Math.sin(t / 600 + ph * 7) + 1) / 2;
        g.fillStyle = `rgba(236,235,239,${0.25 + a * 0.75})`;
        const px = Math.floor(x * canvas.width), py = Math.floor(y * canvas.height);
        g.fillRect(px, py, 1, 1);
        if (big && a > 0.6) { g.fillRect(px - 1, py, 3, 1); g.fillRect(px, py - 1, 1, 3); }
      }
    }
    requestAnimationFrame(draw);
  })(0);
}


/* ---------- cenários dos acabamentos, um por opção ---------- */
function stage(canvas) {
  const H = 180; let W = 320;
  const g = canvas.getContext('2d');
  const scenes = [];
  const band = (c, stops, y0, y1) => {
    const n = 14, cols = stops.map(hex);
    for (let b = 0; b < n; b++) {
      const p = b / (n - 1) * (cols.length - 1), i = Math.min(cols.length - 2, Math.floor(p));
      c.fillStyle = rgb(mix(cols[i], cols[i + 1], p - i));
      const a = Math.round(y0 + b * (y1 - y0) / n), z = Math.round(y0 + (b + 1) * (y1 - y0) / n);
      c.fillRect(0, a, W, z - a + 1);
    }
  };
  const hills = (c, base, amp, f, ph, col) => {
    c.fillStyle = col;
    for (let x = 0; x < W; x++) c.fillRect(x, base - Math.round(amp * (0.6 + 0.4 * Math.sin(x * f + ph)) / 2) * 2, 1, H);
  };
  const DRAW = [
    // Clássico: entardecer roxo
    (c) => { band(c, ['#1f1650', '#4b3a96', '#8a3d9e', '#c25a8f'], 0, 130); hills(c, 140, 34, 0.03, 1, '#2a1d5c'); hills(c, 160, 22, 0.07, 3, '#1a1240'); c.fillStyle = '#120c2e'; c.fillRect(0, 160, W, 20); },
    // Noturno: cidade à noite
    (c) => {
      band(c, ['#07060f', '#15122e', '#2a2152'], 0, 150);
      seed = 11;
      for (let i = 0; i < 80; i++) { c.fillStyle = rnd() > 0.8 ? '#ffffff' : '#8f86c2'; c.fillRect(Math.floor(rnd() * W), Math.floor(rnd() * 90), 1, 1); }
      for (let x = 0; x < W;) {
        const w = 10 + Math.floor(rnd() * 16), h = 30 + Math.floor(rnd() * 70);
        c.fillStyle = '#0d0b1c'; c.fillRect(x, 160 - h, w, h);
        for (let wy = 160 - h + 4; wy < 154; wy += 5) for (let wx = x + 2; wx < x + w - 2; wx += 4) if (rnd() > 0.62) { c.fillStyle = rnd() > 0.5 ? '#ffd59a' : '#b8aee6'; c.fillRect(wx, wy, 2, 2); }
        x += w + 2;
      }
      c.fillStyle = '#07060f'; c.fillRect(0, 160, W, 20);
    },
    // Lilás: céu claro com nuvens
    (c) => {
      band(c, ['#cfc4f5', '#e4dcfb', '#f6f2ff'], 0, 140);
      const cl = sprite('nuvem', 2); seed = 5;
      for (let i = 0; i < 7; i++) c.drawImage(cl, Math.floor(rnd() * W) - 16, 10 + Math.floor(rnd() * 80));
      hills(c, 150, 26, 0.035, 2, '#b8aee6'); hills(c, 166, 18, 0.08, 0, '#9d8fe0'); c.fillStyle = '#8a7bd6'; c.fillRect(0, 166, W, 14);
    },
    // Quatro Cores: dia de sol, morros verdes e flores
    (c) => {
      band(c, ['#3d6fe0', '#6b9cf5', '#a9cdfb'], 0, 140);
      const cl = sprite('nuvem', 2); seed = 9;
      for (let i = 0; i < 5; i++) c.drawImage(cl, Math.floor(rnd() * W) - 16, 8 + Math.floor(rnd() * 60));
      hills(c, 148, 30, 0.04, 0.5, '#3fae5a'); hills(c, 164, 20, 0.09, 2, '#2f8f48');
      c.fillStyle = '#26773b'; c.fillRect(0, 164, W, 16);
      for (let i = 0; i < 40; i++) { c.fillStyle = ['#d8343a', '#f0c419', '#ffffff', '#2f5fd0'][i % 4]; c.fillRect(Math.floor(rnd() * W), 166 + Math.floor(rnd() * 12), 2, 2); }
    },
    // Turbo: pista de corrida ao anoitecer
    (c) => {
      band(c, ['#0f0c1f', '#3a1f4f', '#b0365c', '#f07a4b'], 0, 100);
      c.fillStyle = '#1a1626'; c.fillRect(0, 100, W, H);
      for (let y = 100; y < H; y++) {
        const t = (y - 100) / (H - 100), half = 6 + t * W * 0.55, cx = W * 0.62;
        c.fillStyle = '#3a3646'; c.fillRect(cx - half, y, half * 2, 1);
        const stripe = Math.floor(Math.pow(t, 0.4) * 14) % 2;
        c.fillStyle = stripe ? '#d8343a' : '#f4f1ff';
        const k = Math.max(1, Math.round(t * 10)); c.fillRect(cx - half - k, y, k, 1); c.fillRect(cx + half, y, k, 1);
        if (stripe) { c.fillStyle = '#f0c419'; c.fillRect(cx - Math.max(1, t * 3), y, Math.max(1, t * 6), 1); }
      }
    }
  ];
  function build() {
    W = Math.max(200, Math.round(H * canvas.clientWidth / Math.max(1, canvas.clientHeight)));
    canvas.width = W; canvas.height = H;
    scenes.length = 0;
    for (const d of DRAW) { const o = document.createElement('canvas'); o.width = W; o.height = H; d(o.getContext('2d')); scenes.push(o); }
    g.drawImage(scenes[cur], 0, 0);
  }
  let cur = 0;
  new ResizeObserver(build).observe(canvas);
  // troca em blocos de 8 px que aparecem em ordem aleatória, como numa transição de fase
  function set(i) {
    if (i === cur || !scenes[i]) return;
    cur = i;
    if (reduce) { g.drawImage(scenes[i], 0, 0); return; }
    const B = 8, tiles = [];
    for (let y = 0; y < H; y += B) for (let x = 0; x < W; x += B) tiles.push([x, y]);
    for (let k = tiles.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [tiles[k], tiles[j]] = [tiles[j], tiles[k]]; }
    const per = Math.ceil(tiles.length / 14), src = scenes[i];
    (function step() {
      if (cur !== i) return;
      for (const [x, y] of tiles.splice(0, per)) g.drawImage(src, x, y, B, B, x, y, B, B);
      if (tiles.length) setTimeout(step, 30);
    })();
  }
  return { set };
}


/* ---------- chão em pixel do rodapé: morros, a caixa em pixel e notas ---------- */
function land(canvas) {
  const g = canvas.getContext('2d'), H = 70;
  const box = sprite('caixa'), note = sprite('nota');
  function draw() {
    const W = Math.max(200, Math.round(H * canvas.clientWidth / Math.max(1, canvas.clientHeight)));
    canvas.width = W; canvas.height = H;
    const hill = (base, amp, f, ph, col) => { g.fillStyle = col; for (let x = 0; x < W; x++) g.fillRect(x, base - Math.round(amp * (0.6 + 0.4 * Math.sin(x * f + ph)) / 2) * 2, 1, H); };
    hill(52, 24, 0.035, 1, '#2a2160');
    hill(62, 14, 0.07, 3, '#1d1745');
    g.fillStyle = '#120d2e'; g.fillRect(0, 62, W, 8);
    g.fillStyle = '#2a2160'; for (let x = 0; x < W; x += 4) g.fillRect(x, 62, 2, 1);
    const bx = Math.round(W * 0.78);
    g.drawImage(box, bx, 62 - box.height);
    g.drawImage(note, bx - 14, 30); g.drawImage(note, bx + 18, 22);
  }
  new ResizeObserver(draw).observe(canvas); draw();
}

document.querySelectorAll('canvas[data-pixel="land"]').forEach(land);
document.querySelectorAll('canvas[data-pixel="sky"]').forEach(sky);
document.querySelectorAll('canvas[data-pixel="stars"]').forEach(stars);
document.querySelectorAll('canvas[data-sprite]').forEach((c) => {
  const s = sprite(c.dataset.sprite); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0);
});
const st = document.querySelector('canvas[data-pixel="stage"]');
window.RBPixel = { sprite, stage: st ? stage(st) : { set() {} } };
})();
