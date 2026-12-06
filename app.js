/* Balansvågen — väg lika mycket!
   En trävåg hänger i grenen. Kotten har lagt saker i sin skål; barnet lägger
   saker i den andra tills vågen står rakt. Vågen själv är kvittot: den tippar,
   barnet provar igen, tar bort och lägger till. Var tredje omgång är en
   gissningsomgång: båda skålarna är fyllda och vågen står låst tills barnet
   tryckt på den skål det tror väger mest — då släpper låset och vågen svarar.
   Tränar: tung/lätt som relation, mängd kontra vikt, jämvikt, omvändbar handling.
   Lgr22: matematik (mäta och jämföra) och språk (tung, lätt, väger).
   Ingen förlust, ingen tidspress, ingen text att läsa — bilden och rösten bär. */
'use strict';

const cv = document.getElementById('c');
// Skolappar's snippet (class mode): a round is one weighing. round_done sends, for a balance
// round, the share of the things laid that did not make the pan too heavy; for a guess, 100 or 0
const report = (name, value) => window.skolappar?.event(name, value);
let rondLagda = 0;
const ctx = cv.getContext('2d');

const COL = {
  ink: '#3f3a34', dim: '#7d766c', cream: '#fffaf3', paper: '#fffdf7',
  sky1: '#cfe9f2', sky2: '#eef6e2', grass: '#a8cf8e', grassD: '#8bbb74',
  trunk: '#9a7038', trunkD: '#75532a', wood: '#d8a866', woodD: '#a87b3f', woodL: '#f0d5aa',
  mint: '#7bcbb6', mintD: '#4fae94', coral: '#ef8064', coralD: '#c9553f',
  star: '#f7c948', starD: '#dfa616',
  bowl: '#e2c99c', bowlD: '#b9975f', bowlL: '#f8ecd3', bowlIn: '#7a5a34',
  stone: '#9aa3aa', stoneD: '#6f7981', stoneL: '#cfd6db',
  apple: '#e2604f', appleD: '#b8422f', leaf: '#6fb35c', leafD: '#4f8f43',
  berry: '#5a6bb5', berryD: '#3f4d8c',
  pine: '#a06a37', pineD: '#6d4520', pineL: '#c8935a'
};

/* ---------------- sakerna och deras vikt ---------------- */
const SAKER = {
  sten: { namn: 'Sten', vikt: 3 },
  apple: { namn: 'Äpple', vikt: 2 },
  pinne: { namn: 'Pinne', vikt: 1 },
  bar: { namn: 'Bär', vikt: 1 },
  kotte: { namn: 'Kotte', vikt: 2 }
};
const SORTER = ['sten', 'apple', 'pinne', 'bar', 'kotte'];

const ROST = {
  intro: 'Balansvågen!',
  hjalp: 'Lägg lagom mycket i skålen.',
  balansFraga: 'Väg lika mycket som Kotten!',
  gissaFraga: 'Vilken skål väger mest?',
  tungt: 'Oj, nu blev det för tungt. Ta bort något!',
  jamn: 'Nu väger det lika! Bra jobbat!',
  ratt: 'Du gissade rätt!',
  tank: 'Tänk så det kan vara!',
  vansterMest: 'Den vänstra skålen vägde mest!',
  hogerMest: 'Den högra skålen vägde mest!',
  fest: 'Sex stjärnor! Bra jobbat!',
  fri: 'Lek fritt med vågen!',
  last: 'Den skålen har redan.'
};

const MODES = ['balans', 'balans', 'gissa', 'balans', 'gissa', 'balans'];
const ANTAL_RUNDOR = MODES.length;

/* ---------------- tillstånd ---------------- */
let W = 0, H = 0, DPR = 1;
const L = {};
const G = {
  screen: 'intro', runda: 0, mode: 'balans',
  vanster: [], hoger: [], tray: [],
  ang: 0, stjarnor: 0, klar: false, jamnT: 0,
  gissat: null, gissRatt: null, over: 0, hint: false,
  wrongT: 0, till: 0, tungSagd: -9, fragaT: -9,
  hits: [], conf: [], drag: null, t: 0, pulse: 0
};
window.__errs = [];

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function vikt(arr) { let s = 0; for (let i = 0; i < arr.length; i++) s += SAKER[arr[i]].vikt; return s; }

/* ---------------- canvas och layout ---------------- */
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = Math.max(300, window.innerWidth || 300);
  H = Math.max(300, window.innerHeight || 300);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  layout();
}

function layout() {
  L.portrait = H >= W;
  L.branchY = H * 0.115;
  L.signY = H * (L.portrait ? 0.215 : 0.225);

  // vågen: bommen ska fylla ytan mellan skylten och backen, skålarna ska rymma en hög
  L.px = W / 2;
  L.py = H * (L.portrait ? 0.415 : 0.395);
  L.half = clamp(Math.min(W * 0.375, H * 0.30), 92, 330);
  L.str = clamp(H * 0.075, 30, 92);
  L.bowlW = clamp(L.half * 0.76, 78, 220);
  L.bowlH = L.bowlW * 0.56;

  // Kotten står på marken till vänster om backen (inte ovanpå korten)
  L.kSize = clamp(Math.min(W, H) * 0.135, 56, 118);

  // spelkorten längst ner, med plats för Kotten till vänster
  const n = Math.max(1, G.tray.length);
  const spel = (G.screen === 'spel' || G.screen === 'fest');
  const inset = spel ? L.kSize * 1.18 : 0;
  L.gap = Math.min(12, W * 0.020);
  const avail = W - inset - Math.max(8, W * 0.02);
  L.cardW = clamp(Math.min((avail - (n - 1) * L.gap) / n, 148), 44, 148);
  L.cardH = clamp(Math.min(L.cardW * 0.98, H * 0.195), 50, 116);
  L.cardY = H - L.cardH - Math.max(8, H * 0.018);
  const tot = n * L.cardW + (n - 1) * L.gap;
  const x0 = inset + Math.max(6, (avail - tot) / 2);
  L.cardX = (i) => x0 + L.cardW / 2 + i * (L.cardW + L.gap);
  L.labelFs = clamp(L.cardW * 0.118, 9, 15);

  // Kotten
  L.kX = L.kSize * 0.55 + 4;
  L.kFeet = spel ? L.cardY + L.cardH : H * 0.94;

  L.starR = clamp(Math.min(W, H) * 0.019, 7, 15);
  L.signFs = clamp(W * 0.026, 11, 20);
}

/* ---------------- små hjälpare ---------------- */
function rr(x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function el(x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.4, rx), Math.max(0.4, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}
function tri(a, b, c, fill) {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function setFont(fs) { ctx.font = 'bold ' + fs.toFixed(1) + 'px ui-rounded, "Trebuchet MS", system-ui, sans-serif'; }
function mw(str, fs) { setFont(fs); return ctx.measureText(str).width; }
function text(str, x, y, fs, col, align) {
  setFont(fs);
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col || COL.ink;
  ctx.fillText(str, x, y);
}
function fitFont(str, fs, maxW, min) {
  let f = fs;
  while (mw(str, f) > maxW && f > min) f -= 0.5;
  return f;
}
function starPath(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/* ---------------- ljud ---------------- */
let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
function tone(freq, dur, type, vol, delay, slideTo) {
  const a = actx; if (!a) return;
  const t0 = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
const SND = {
  knapp: () => tone(520, 0.06, 'sine', 0.026),
  lyft: () => tone(620, 0.07, 'triangle', 0.03),
  lagg: () => { tone(430, 0.09, 'triangle', 0.035); tone(300, 0.13, 'sine', 0.03, 0.08, 250); },
  plock: () => { tone(560, 0.07, 'triangle', 0.028); tone(760, 0.06, 'triangle', 0.02, 0.06); },
  over: () => { tone(220, 0.16, 'sine', 0.04, 0, 170); tone(180, 0.14, 'sine', 0.028, 0.13, 150); },
  jamn: () => { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.26, 'triangle', 0.045, i * 0.10)); },
  giss: () => { tone(700, 0.10, 'sine', 0.03); },
  win: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.05, i * 0.1)); }
};

/* ---------------- röst ---------------- */

function speak(str, now) {
  /* rösten är en inspelad mp3-fil (Shipholm TTS) – saknas den är appen tyst */
  if (!str) return;
  if (window.__rost && window.__rost(str)) return;
}

/* ---------------- bakgrund ---------------- */
function drawBakgrund() {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.7);
  g.addColorStop(0, COL.sky1); g.addColorStop(1, COL.sky2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // mjuka moln
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  [[0.22, 0.075, 0.075], [0.72, 0.055, 0.055], [0.52, 0.145, 0.045]].forEach(([fx, fy, fr]) => {
    const cx = W * fx, cy = H * fy, r = Math.min(W, H) * fr;
    el(cx, cy, r * 1.5, r * 0.62, 'rgba(255,255,255,.55)');
    el(cx - r * 0.5, cy + r * 0.14, r * 0.7, r * 0.48, 'rgba(255,255,255,.55)');
    el(cx + r * 0.6, cy + r * 0.16, r * 0.62, r * 0.44, 'rgba(255,255,255,.55)');
  });
  ctx.fillStyle = 'rgba(0,0,0,0)';

  // kullar
  ctx.fillStyle = '#b9d9a3';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.62);
  ctx.quadraticCurveTo(W * 0.30, H * 0.55, W * 0.58, H * 0.63);
  ctx.quadraticCurveTo(W * 0.82, H * 0.69, W, H * 0.61);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

  ctx.fillStyle = COL.grass;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.72);
  ctx.quadraticCurveTo(W * 0.36, H * 0.66, W * 0.68, H * 0.73);
  ctx.quadraticCurveTo(W * 0.88, H * 0.77, W, H * 0.72);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

  ctx.strokeStyle = COL.grassD; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const x = (i * 91.7 + 23) % W, y = H * (0.76 + 0.18 * ((i * 37) % 10) / 10);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 3, y - 8, x + 7, y - 13);
    ctx.stroke();
  }

  drawGren();
}

function drawGren() {
  const y = L.branchY;
  // bladverk ovanför grenen
  for (let i = 0; i < 9; i++) {
    const x = W * (0.04 + i * 0.115);
    const r = Math.min(W, H) * (0.052 + 0.012 * ((i * 7) % 3));
    el(x, y - r * 0.55, r * 1.25, r * 0.85, i % 2 ? '#8fc27a' : '#a3d18c');
  }
  // grenen
  ctx.strokeStyle = COL.trunkD; ctx.lineWidth = Math.max(9, H * 0.019); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, y + 6);
  ctx.quadraticCurveTo(W * 0.5, y - 8, W + 10, y + 4);
  ctx.stroke();
  ctx.strokeStyle = COL.trunk; ctx.lineWidth = Math.max(5, H * 0.011);
  ctx.beginPath();
  ctx.moveTo(-10, y + 1);
  ctx.quadraticCurveTo(W * 0.5, y - 13, W + 10, y - 1);
  ctx.stroke();
}

/* ---------------- vågen ---------------- */
function beamEnds() {
  const c = Math.cos(G.ang), s = Math.sin(G.ang);
  // måste följa canvas-rotationen i drawVag (rotate(+ang) vrider medurs,
  // så den vänstra änden hamnar OVANFÖR pivoten när ang är positiv)
  return {
    lx: L.px - c * L.half, ly: L.py - s * L.half,
    rx: L.px + c * L.half, ry: L.py + s * L.half
  };
}

function panGeom(side) {
  const e = beamEnds();
  const ex = side === 'v' ? e.lx : e.rx;
  const ey = side === 'v' ? e.ly : e.ry;
  return { ex: ex, ey: ey, cx: ex, rimY: ey + L.str, w: L.bowlW, h: L.bowlH };
}

function drawVag() {
  // rep från grenen ner till vågens öra
  ctx.strokeStyle = '#8a6b45'; ctx.lineWidth = Math.max(2, H * 0.004);
  ctx.beginPath(); ctx.moveTo(L.px, L.branchY + 2); ctx.lineTo(L.px, L.py - 10); ctx.stroke();

  // öra / fäste
  el(L.px, L.py - 4, Math.max(4, L.half * 0.045), Math.max(4, L.half * 0.045), COL.woodD);

  // bommen
  ctx.save();
  ctx.translate(L.px, L.py);
  ctx.rotate(G.ang);
  ctx.shadowColor = 'rgba(70,50,30,.22)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
  const bh = Math.max(10, L.half * 0.085);
  rr(-L.half - bh * 0.6, -bh / 2, (L.half + bh * 0.6) * 2, bh, bh / 2);
  const bg = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2);
  bg.addColorStop(0, COL.woodL); bg.addColorStop(0.55, COL.wood); bg.addColorStop(1, COL.woodD);
  ctx.fillStyle = bg; ctx.fill();
  ctx.restore();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

  // bult i mitten
  el(L.px, L.py, Math.max(4, bh * 0.34), Math.max(4, bh * 0.34), '#6d5540');

  drawPan('v');
  drawPan('h');

  // låset på gissningsomgången: vågen står stilla tills barnet har gissat
  if (G.screen === 'spel' && G.mode === 'gissa' && !G.gissat) {
    const bw = Math.max(10, L.half * 0.07);
    ctx.save();
    ctx.translate(L.px + L.half * 0.18, L.py - Math.sin(0) * 0 - bw * 0.1);
    ctx.rotate(G.ang);
    rr(-bw * 0.5, -bw * 0.75, bw, bw * 1.5, bw * 0.3);
    ctx.fillStyle = COL.coral; ctx.fill();
    ctx.strokeStyle = COL.coralD; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
}

function drawPan(side) {
  const p = panGeom(side);
  const arr = side === 'v' ? G.vanster : G.hoger;
  const cx = p.cx, rimY = p.rimY, w = p.w, h = p.h;
  const topW = w / 2;
  const skaka = (G.wrongT > 0 && side === 'h' && G.screen === 'spel') ? Math.sin(G.t * 42) * 3.2 : 0;

  ctx.save();
  ctx.translate(skaka, 0);

  // repen från bomänden ner till skålens kant
  ctx.strokeStyle = '#8a6b45';
  ctx.lineWidth = Math.max(2, w * 0.013);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.ex, p.ey); ctx.lineTo(cx - topW * 0.84, rimY);
  ctx.moveTo(p.ex, p.ey); ctx.lineTo(cx + topW * 0.84, rimY);
  ctx.stroke();
  el(p.ex, p.ey, Math.max(3.5, w * 0.045), Math.max(3.5, w * 0.045), COL.woodD);
  el(cx - topW * 0.84, rimY, Math.max(2.5, w * 0.028), Math.max(2.5, w * 0.028), COL.woodD);
  el(cx + topW * 0.84, rimY, Math.max(2.5, w * 0.028), Math.max(2.5, w * 0.028), COL.woodD);

  // skålens kropp (rund skål, inte tratt)
  const botY = rimY + h;
  const botW = topW * 0.34;
  ctx.beginPath();
  ctx.moveTo(cx - topW, rimY);
  ctx.bezierCurveTo(cx - topW, rimY + h * 0.70, cx - botW * 1.9, botY, cx, botY);
  ctx.bezierCurveTo(cx + botW * 1.9, botY, cx + topW, rimY + h * 0.70, cx + topW, rimY);
  ctx.closePath();
  const bg = ctx.createLinearGradient(cx - topW, 0, cx + topW, 0);
  bg.addColorStop(0, COL.bowlD); bg.addColorStop(0.32, COL.bowl);
  bg.addColorStop(0.60, COL.bowlL); bg.addColorStop(1, COL.bowlD);
  ctx.fillStyle = bg; ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,.42)';
  ctx.lineWidth = Math.max(1.5, w * 0.011);
  ctx.stroke();

  // insidan (mynningen) – grund, så det inte ser ut som ett hål under sakerna
  ctx.beginPath();
  ctx.ellipse(cx, rimY, topW * 0.96, h * 0.13, 0, 0, Math.PI * 2);
  const ig = ctx.createLinearGradient(0, rimY - h * 0.13, 0, rimY + h * 0.13);
  ig.addColorStop(0, '#8a6a44'); ig.addColorStop(0.55, '#9c7a4e'); ig.addColorStop(1, '#b08a58');
  ctx.fillStyle = ig; ctx.fill();
  // skugga i botten där sakerna vilar
  ctx.beginPath();
  ctx.ellipse(cx, rimY + h * 0.03, topW * 0.74, h * 0.10, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(90,60,30,.14)'; ctx.fill();

  // sakerna: en hög som vilar på skålens kant, aldrig utanför kanterna
  const n = arr.length;
  const cols = n <= 3 ? Math.max(1, n) : 3;
  const krymp = n > 6 ? 0.86 : 1;
  const box = Math.min(w * 0.35, (w * 0.80) / cols) * krymp;
  const gap = box * 0.16;
  const radH = box * 0.80;
  const bas = rimY - h * 0.01;          // nederraden vilar strax ovanför kanten, resten staplas uppåt
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - topW * 0.99, rimY - 3.6 * h, topW * 1.98, 3.6 * h + h * 0.30);
  ctx.clip();
  const rader = Math.ceil(n / cols);
  for (let r = 0; r < rader; r++) {
    const från = r * cols, till = Math.min(n, från + cols);
    const bredder = [];
    for (let i = från; i < till; i++) bredder.push(sakBredd(arr[i], box));
    const summa = bredder.reduce((a, b) => a + b, 0) + gap * (bredder.length - 1);
    let px = cx - summa / 2;
    for (let i = från; i < till; i++) {
      const kind = arr[i], bw = bredder[i - från];
      const s = sakS(kind, box);
      const f = SAK_FORM[kind] || SAK_FORM.sten;
      const hh = (s / 100) * f.h;
      const x = px + bw / 2;
      const flat = hh < box * 0.5;
      const y = bas + (flat ? h * 0.05 : 0) - r * radH - hh / 2;
      const rot = ((i * 37) % 5 - 2) * 0.05;
      drawSak(kind, x, y, s, rot);
      if (G.screen === 'fest' || (G.screen === 'spel' && side === 'h' && G.mode === 'balans')) {
        G.hits.push({
          kind: 'sak', id: 's' + side + i, side: side, idx: i,
          x: x - bw * 0.6, y: y - hh * 0.6, w: bw * 1.2, h: hh * 1.2, cx: x, cy: y
        });
      }
      px += bw + gap;
    }
  }
  ctx.restore();

  // skuggan från skålens framkant över sakernas nederkant → de ser ut att ligga i skålen
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, rimY, topW * 0.96, h * 0.13, 0, 0, Math.PI * 2);
  ctx.clip();
  const sg = ctx.createLinearGradient(0, rimY - h * 0.16, 0, rimY + h * 0.10);
  sg.addColorStop(0, 'rgba(70,45,20,0)');
  sg.addColorStop(0.65, 'rgba(70,45,20,.16)');
  sg.addColorStop(1, 'rgba(70,45,20,.42)');
  ctx.fillStyle = sg;
  ctx.fillRect(cx - topW, rimY - h * 0.16, topW * 2, h * 0.30);
  ctx.restore();

  // framkanten: bara nederkanten av skålen, så sakerna syns ligga i den
  ctx.beginPath();
  ctx.ellipse(cx, rimY, topW, h * 0.15, 0, 0, Math.PI);
  ctx.closePath();
  const rg = ctx.createLinearGradient(0, rimY, 0, rimY + h * 0.17);
  rg.addColorStop(0, COL.bowlL); rg.addColorStop(1, COL.bowl);
  ctx.fillStyle = rg; ctx.fill();
  // kanten: mörk ring + ljus insida, så skålen får en riktig kant
  ctx.strokeStyle = 'rgba(90,60,30,.55)';
  ctx.lineWidth = Math.max(2, w * 0.016);
  ctx.beginPath();
  ctx.ellipse(cx, rimY, topW, h * 0.15, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.lineWidth = Math.max(1, w * 0.008);
  ctx.beginPath();
  ctx.ellipse(cx, rimY - h * 0.015, topW * 0.95, h * 0.13, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.restore();

  // släppskugga: visar var saken hamnar när man drar
  if (G.drag && side === 'h' && G.screen !== 'intro') {
    const pul = 0.5 + 0.5 * Math.sin(G.t * 5.0);
    ctx.save();
    ctx.setLineDash([9, 7]);
    ctx.strokeStyle = 'rgba(79,174,148,' + (0.5 + 0.35 * pul).toFixed(2) + ')';
    ctx.lineWidth = 3 + 1.5 * pul;
    ctx.beginPath();
    ctx.ellipse(cx, rimY + h * 0.18, topW + 8, h * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // gissningsomgång: skålarna är tryckytor och pulserar
  if (G.screen === 'spel' && G.mode === 'gissa' && !G.gissat) {
    const pul = 0.5 + 0.5 * Math.sin(G.t * 4.2);
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = 'rgba(79,174,148,' + (0.45 + 0.4 * pul).toFixed(2) + ')';
    ctx.lineWidth = 2 + 2 * pul;
    ctx.beginPath();
    ctx.arc(cx, rimY + h * 0.35, topW + 10 + 4 * pul, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    G.hits.push({
      kind: 'skal', id: 'skal' + side, side: side,
      x: cx - topW - 12, y: rimY - h * 0.6, w: (topW + 12) * 2, h: h * 2.3,
      cx: cx, cy: rimY + h * 0.3
    });
  }
}

/* ---------------- sakerna ---------------- */
/* Formen ritas i ett 100-enheters rutnät. storlek säger hur stor saken ser ut
   jämfört med de andra: tyngre sak = större bild, så vikten syns med ögat. */
const SAK_FORM = {
  sten: { w: 92, h: 78, storlek: 1.00 },
  apple: { w: 78, h: 86, storlek: 0.90 },
  kotte: { w: 52, h: 82, storlek: 0.84 },
  pinne: { w: 90, h: 48, storlek: 0.66 },
  bar: { w: 66, h: 64, storlek: 0.62 }
};
function sakS(kind, box) {
  const f = SAK_FORM[kind] || SAK_FORM.sten;
  return 100 * (box * f.storlek) / Math.max(f.w, f.h);
}
function sakBredd(kind, box) {
  const f = SAK_FORM[kind] || SAK_FORM.sten;
  return (sakS(kind, box) / 100) * f.w;
}

function drawSak(kind, x, y, s, rot) {
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  const u = s / 100;
  const TAU = Math.PI * 2;

  if (kind === 'sten') {
    const pts = [[-42, 18], [-47, -8], [-32, -32], [-6, -41], [20, -33], [42, -10], [37, 18], [10, 34], [-18, 32]];
    ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(p[0] * u, p[1] * u) : ctx.moveTo(p[0] * u, p[1] * u));
    ctx.closePath();
    const g = ctx.createLinearGradient(-30 * u, -40 * u, 30 * u, 34 * u);
    g.addColorStop(0, COL.stoneL); g.addColorStop(0.55, COL.stone); g.addColorStop(1, COL.stoneD);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = COL.stoneD; ctx.lineWidth = 3.2 * u; ctx.lineJoin = 'round'; ctx.stroke();
    el(-13 * u, -14 * u, 15 * u, 9 * u, 'rgba(255,255,255,.42)');
    el(16 * u, 8 * u, 7 * u, 4.5 * u, 'rgba(90,100,110,.28)');

  } else if (kind === 'apple') {
    ctx.strokeStyle = COL.trunkD; ctx.lineWidth = 7 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -26 * u); ctx.quadraticCurveTo(2 * u, -38 * u, 7 * u, -45 * u); ctx.stroke();
    ctx.save(); ctx.translate(7 * u, -43 * u); ctx.rotate(-0.55);
    ctx.beginPath(); ctx.ellipse(16 * u, 0, 18 * u, 8 * u, 0, 0, TAU);
    ctx.fillStyle = COL.leaf; ctx.fill();
    ctx.strokeStyle = COL.leafD; ctx.lineWidth = 2 * u; ctx.stroke();
    ctx.restore();
    const g = ctx.createRadialGradient(-12 * u, -12 * u, 3 * u, 2 * u, 2 * u, 42 * u);
    g.addColorStop(0, '#f0846c'); g.addColorStop(0.6, COL.apple); g.addColorStop(1, COL.appleD);
    ctx.beginPath();
    ctx.moveTo(0, -28 * u);
    ctx.bezierCurveTo(30 * u, -42 * u, 40 * u, -8 * u, 26 * u, 18 * u);
    ctx.bezierCurveTo(14 * u, 36 * u, -14 * u, 36 * u, -26 * u, 18 * u);
    ctx.bezierCurveTo(-40 * u, -8 * u, -30 * u, -42 * u, 0, -28 * u);
    ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(160,60,45,.45)'; ctx.lineWidth = 2.4 * u; ctx.stroke();
    el(-11 * u, -8 * u, 11 * u, 7.5 * u, 'rgba(255,255,255,.5)');

  } else if (kind === 'pinne') {
    // kvist: avsmalnande, gråbrun bark, kvist och ett brott i änden
    ctx.save(); ctx.rotate(-0.26); ctx.lineCap = 'round';
    // liten kvist
    ctx.strokeStyle = '#7d5a33'; ctx.lineWidth = 7 * u;
    ctx.beginPath(); ctx.moveTo(-10 * u, -2 * u); ctx.quadraticCurveTo(-4 * u, -14 * u, 2 * u, -21 * u); ctx.stroke();
    ctx.strokeStyle = '#a8804c'; ctx.lineWidth = 4 * u;
    ctx.beginPath(); ctx.moveTo(-10 * u, -2 * u); ctx.quadraticCurveTo(-4 * u, -14 * u, 2 * u, -21 * u); ctx.stroke();
    // stammen: fylld, avsmalnande form
    ctx.beginPath();
    ctx.moveTo(-42 * u, -1 * u);
    ctx.quadraticCurveTo(-2 * u, -16 * u, 42 * u, -7 * u);
    ctx.quadraticCurveTo(42 * u, 2 * u, 0, -2 * u);
    ctx.quadraticCurveTo(-22 * u, 2 * u, -42 * u, 9 * u);
    ctx.closePath();
    const pg = ctx.createLinearGradient(0, -16 * u, 0, 10 * u);
    pg.addColorStop(0, '#c39a63'); pg.addColorStop(0.55, '#a8804c'); pg.addColorStop(1, '#7d5a33');
    ctx.fillStyle = pg; ctx.fill();
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 2.2 * u; ctx.stroke();
    // bark: mörka streck och en kvistknopp
    ctx.strokeStyle = 'rgba(107,74,42,.75)'; ctx.lineWidth = 1.8 * u;
    ctx.beginPath(); ctx.moveTo(-30 * u, -3 * u); ctx.lineTo(-22 * u, -4 * u); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12 * u, -7 * u); ctx.lineTo(-4 * u, -8 * u); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12 * u, -9 * u); ctx.lineTo(20 * u, -10 * u); ctx.stroke();
    el(28 * u, -8 * u, 3.4 * u, 2.6 * u, '#6b4a2a');
    ctx.restore();

  } else if (kind === 'bar') {
    const berry = (bx, by, r) => {
      el(bx, by, r, r * 0.94, COL.berryD);
      el(bx, by - r * 0.06, r * 0.92, r * 0.86, COL.berry);
      el(bx - r * 0.32, by - r * 0.34, r * 0.32, r * 0.24, 'rgba(255,255,255,.45)');
    };
    berry(-15 * u, 13 * u, 17 * u);
    berry(16 * u, 13 * u, 17 * u);
    berry(0, -11 * u, 18 * u);
    ctx.strokeStyle = COL.leafD; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -26 * u); ctx.lineTo(2 * u, -36 * u); ctx.stroke();
    ctx.save(); ctx.translate(2 * u, -36 * u); ctx.rotate(-0.6);
    ctx.beginPath(); ctx.ellipse(9 * u, 0, 10 * u, 5 * u, 0, 0, TAU);
    ctx.fillStyle = COL.leaf; ctx.fill();
    ctx.restore();

  } else {
    // kotte: äggformad kropp med fjäll
    const g = ctx.createLinearGradient(-24 * u, 0, 24 * u, 0);
    g.addColorStop(0, COL.pineD); g.addColorStop(0.45, COL.pine); g.addColorStop(1, COL.pineL);
    ctx.beginPath(); ctx.ellipse(0, 4 * u, 24 * u, 34 * u, 0, 0, TAU);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(80,50,20,.6)'; ctx.lineWidth = 2.4 * u; ctx.stroke();
    ctx.strokeStyle = COL.pineD; ctx.lineWidth = 2.6 * u; ctx.lineCap = 'round';
    for (let r = 0; r < 5; r++) {
      const yy = -17 * u + r * 11 * u, k = 1 - r * 0.11;
      for (let c = -1; c <= 1; c++) {
        ctx.beginPath();
        ctx.arc(c * 12 * u * k, yy, 8 * u * k, 0.12 * Math.PI, 0.88 * Math.PI);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = COL.trunkD; ctx.lineWidth = 5 * u;
    ctx.beginPath(); ctx.moveTo(0, -31 * u); ctx.lineTo(1 * u, -42 * u); ctx.stroke();
  }
  ctx.restore();
}

/* ---------------- skylten ---------------- */
function drawSkylt(str, stor) {
  const fs = L.signFs * (stor ? 1.75 : 1);
  const w = Math.max(120, mw(str, fs) + fs * 2.2);
  const h = fs * 2.05;
  const x = W / 2 - w / 2, y = L.signY - h / 2;

  ctx.strokeStyle = '#8a6b45'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - w * 0.36, L.branchY + 4); ctx.lineTo(W / 2 - w * 0.36, y);
  ctx.moveTo(W / 2 + w * 0.36, L.branchY + 4); ctx.lineTo(W / 2 + w * 0.36, y);
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = 'rgba(60,50,40,.18)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  rr(x, y, w, h, h * 0.32);
  ctx.fillStyle = COL.paper; ctx.fill();
  ctx.restore();
  rr(x + 1.6, y + 1.6, w - 3.2, h - 3.2, h * 0.31);
  ctx.strokeStyle = 'rgba(150,120,85,.55)'; ctx.lineWidth = 2.4; ctx.stroke();

  text(str, W / 2, y + h * 0.52, fs, COL.ink);
  return { w: w, h: h };
}

/* ---------------- kortleken ---------------- */
function drawKort() {
  G.tray.forEach((k, i) => {
    const x = L.cardX(i) - L.cardW / 2, y = L.cardY;
    const w = L.cardW, h = L.cardH;
    const dras = G.drag && G.drag.i === i;
    const lyft = dras ? 4 : 0;

    ctx.save();
    ctx.shadowColor = 'rgba(60,50,40,.20)';
    ctx.shadowBlur = dras ? 16 : 6;
    ctx.shadowOffsetY = dras ? 8 : 3;
    rr(x, y - lyft, w, h, Math.min(16, w * 0.12));
    ctx.fillStyle = COL.paper; ctx.fill();
    ctx.restore();

    rr(x + 1.5, y + 1.5 - lyft, w - 3, h - 3, Math.min(16, w * 0.12));
    ctx.lineWidth = 2.2; ctx.strokeStyle = 'rgba(120,105,85,.45)'; ctx.stroke();

    if (G.hint && SAKER[k].vikt === 1) {
      const p = 0.5 + 0.5 * Math.sin(G.t * 5.2);
      rr(x - 4 - p * 5, y - 4 - p * 5 - lyft, w + 8 + p * 10, h + 8 + p * 10, 20);
      ctx.strokeStyle = 'rgba(247,201,72,' + (0.35 + 0.5 * p).toFixed(2) + ')';
      ctx.lineWidth = 3 + p * 3; ctx.stroke();
    }

    const ikBox = Math.min(w * 0.58, h * 0.52);
    drawSak(k, x + w / 2, y + h * 0.34 - lyft, sakS(k, ikBox));
    const fs = fitFont(SAKER[k].namn, L.labelFs, w - 10, 9);
    text(SAKER[k].namn, x + w / 2, y + h * 0.70 - lyft, fs, COL.ink);

    // vikten som prickar
    const n = SAKER[k].vikt;
    const pr = clamp(w * 0.035, 2.2, 5);
    const gap = pr * 3;
    for (let j = 0; j < n; j++) {
      el(x + w / 2 + (j - (n - 1) / 2) * gap, y + h * 0.855 - lyft, pr, pr, '#b08956');
    }

    if (!dras) G.hits.push({ kind: 'kort', id: 'kort' + i, i: i, x: x, y: y - 6, w: w, h: h + 6, cx: x + w / 2, cy: y + h / 2 });
  });

  // kortet som dras följer fingret
  if (G.drag) {
    const k = G.tray[G.drag.i];
    const sz = Math.min(L.cardW, 110);
    if (k) {
      ctx.save();
      ctx.globalAlpha = 0.95;
      drawSak(k, G.drag.x, G.drag.y, sakS(k, sz * 0.9));
      ctx.restore();
    }
  }
}

/* ---------------- stjärnorna ---------------- */
function drawStjarnor() {
  const r = L.starR, y = H * 0.048;
  const gap = r * 2.7;
  for (let i = 0; i < ANTAL_RUNDOR; i++) {
    const x = W - 14 - r - (ANTAL_RUNDOR - 1 - i) * gap;
    const tagen = i < G.stjarnor;
    const pop = (tagen && i === G.stjarnor - 1) ? 1 + 0.18 * Math.max(0, Math.sin(G.t * 5)) : 1;
    starPath(x, y, r * pop);
    if (tagen) { ctx.fillStyle = COL.star; ctx.fill(); ctx.strokeStyle = COL.starD; ctx.lineWidth = 1.4; ctx.stroke(); }
    else { ctx.strokeStyle = 'rgba(120,110,95,.45)'; ctx.lineWidth = 1.6; ctx.stroke(); }
  }
}

/* ---------------- Kotten ---------------- */
function drawKotten(x, feet, size, wave) {
  if (!window.KOTTEN) return;
  ctx.save();
  el(x, feet - size * 0.02, size * 0.26, size * 0.055, 'rgba(60,80,50,.20)');
  KOTTEN.drawAtFeet(ctx, x, feet, size, { wave: !!wave });
  ctx.restore();
}

function drawVidare(cx, cy, r, typ, tint) {
  const p = 1 + 0.035 * Math.sin(G.t * 6.2);
  el(cx, cy + r * 0.10, r * 1.02, r * 0.98, 'rgba(60,80,50,.16)');
  el(cx, cy, r * p, r * p, tint || COL.mint);
  el(cx, cy, r * p * 0.88, r * p * 0.88, 'rgba(255,255,255,.22)');
  if (typ === 'play') {
    tri([cx - r * 0.24, cy - r * 0.36], [cx - r * 0.24, cy + r * 0.36], [cx + r * 0.40, cy], '#fffaf3');
  } else {
    ctx.strokeStyle = '#fffaf3'; ctx.lineWidth = r * 0.16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.40, -0.5, Math.PI * 1.55); ctx.stroke();
    const a = Math.PI * 1.55, px = cx + Math.cos(a) * r * 0.40, py = cy + Math.sin(a) * r * 0.40;
    const tx = -Math.sin(a), ty = Math.cos(a);
    const nx = -ty, ny = tx;
    tri([px + tx * r * 0.20, py + ty * r * 0.20],
      [px - tx * r * 0.04 + nx * r * 0.16, py - ty * r * 0.04 + ny * r * 0.16],
      [px - tx * r * 0.04 - nx * r * 0.16, py - ty * r * 0.04 - ny * r * 0.16], '#fffaf3');
  }
  return { kind: 'knapp', id: typ === 'play' ? 'start' : 'igen', x: cx - r * p - 10, y: cy - r * p - 10, w: (r * p + 10) * 2, h: (r * p + 10) * 2, cx: cx, cy: cy };
}

/* ---------------- skärmar ---------------- */
function drawSpel() {
  drawVag();
  drawSkylt(G.mode === 'gissa' ? ROST.gissaFraga : ROST.balansFraga, false);
  drawKort();
  drawStjarnor();
  drawKotten(L.kX, L.kFeet, L.kSize, G.klar || G.jamnT > 0);

  if (G.wrongT > 0) {
    const a = Math.min(1, G.wrongT * 2);
    ctx.globalAlpha = a;
    const fs = clamp(W * 0.026, 11, 18);
    const tw = mw('För tungt!', fs) + 30;
    const py = L.py + L.half * 0.34;
    rr(W / 2 - tw / 2, py - fs, tw, fs * 2.0, fs);
    ctx.fillStyle = 'rgba(255,250,243,.95)'; ctx.fill();
    text('För tungt!', W / 2, py, fs, COL.coralD);
    ctx.globalAlpha = 1;
  }
}

function drawIntro() {
  drawVag();
  drawSkylt(ROST.intro, true);
  drawKotten(W / 2, L.kFeet, L.kSize, true);

  const by = H * (L.portrait ? 0.66 : 0.645);
  const r = clamp(Math.min(W, H) * 0.088, 30, 74);
  G.hits.push(drawVidare(W / 2, by, r, 'play', COL.mint));
  text(ROST.hjalp, W / 2, by + r + Math.min(26, H * 0.035), clamp(W * 0.024, 10, 17), COL.dim);
}

function drawFest() {
  drawVag();
  drawSkylt(ROST.fest, false);
  drawKort();
  drawStjarnor();
  drawKotten(L.kX, L.kFeet, L.kSize, true);
  text(ROST.fri, W / 2, L.signY + L.signFs * 1.55, clamp(W * 0.023, 10, 16), COL.dim);

  // "igen" uppe till vänster men under Kottens hörn, så fliken aldrig ligger på knappen
  const br = clamp(Math.min(W, H) * 0.062, 24, 50);
  G.hits.push(drawVidare(12 + br, 84 + br, br, 'igen', COL.coral));
}

/* ---------------- spelregler ---------------- */
function viktTillSak(v) {
  if (v >= 3) return 'sten';
  if (v === 2) return Math.random() < 0.55 ? 'apple' : 'kotte';
  return Math.random() < 0.5 ? 'pinne' : 'bar';
}
function dela(total) {
  const delar = [];
  while (total > 0) {
    const sista = total <= 3;
    const w = sista ? total : 1 + Math.floor(Math.random() * 3);
    delar.push(w);
    total -= w;
  }
  return delar;
}

function nyRunda(i, tyst) {
  G.runda = i;
  G.mode = MODES[i];
  G.vanster = []; G.hoger = [];
  G.gissat = null; G.gissRatt = null;
  G.klar = false; G.jamnT = 0; G.over = 0; G.hint = false;
  G.wrongT = 0; G.till = 0; G.tungSagd = -9;
  G.ang = 0;
  rondLagda = 0;
  report('round_start');

  if (G.mode === 'balans') {
    // Välj lösningen först: en kombination på 3–6 som Kotten har i sin skål, så rundan alltid
    // går att väga upp med det som ligger på backen. Backen får lösningen plus minst en lockande
    // sak som väger fel.
    const kombos = [];
    for (let m = 1; m < 32; m++) {
      let sum = 0, antal = 0;
      const items = [];
      for (let b = 0; b < SORTER.length; b++) {
        if ((m >> b) & 1) { sum += SAKER[SORTER[b]].vikt; antal++; items.push(SORTER[b]); }
      }
      if (sum >= 3 && sum <= 6 && antal <= 3) kombos.push({ sum, items });
    }
    const k = kombos[Math.floor(Math.random() * kombos.length)];
    G.vanster = k.items.slice().sort((a, b) => SAKER[a].vikt - SAKER[b].vikt);
    const extra = shuffle(SORTER.filter((x) => k.items.indexOf(x) < 0))
      .slice(0, Math.max(1, 4 - k.items.length));
    G.tray = shuffle(k.items.concat(extra));
  } else {
    const l = 2 + Math.floor(Math.random() * 4);           // 2..5
    let r;
    do { r = 1 + Math.floor(Math.random() * 6); } while (Math.abs(r - l) < 1 || Math.abs(r - l) > 2 || r < 1);
    G.vanster = dela(l).map(viktTillSak);
    G.hoger = dela(r).map(viktTillSak);
    G.tray = [];
  }
  layout();
  if (!tyst) speak(G.mode === 'gissa' ? ROST.gissaFraga : ROST.balansFraga, true);
  G.fragaT = G.t;
}

function start() {
  audio(); SND.knapp();
  G.screen = 'spel';
  G.stjarnor = 0;
  nyRunda(0, true);
  layout();
  speak(ROST.balansFraga, true);
}

function klarRunda() {
  if (G.klar) return;
  G.klar = true;
  report('round_done', rondLagda ? Math.round(100 * Math.max(0, rondLagda - G.over) / rondLagda) : 100);
  G.stjarnor = Math.min(ANTAL_RUNDOR, G.stjarnor + 1);
  SND.jamn();
  speak(ROST.jamn, true);
  for (let i = 0; i < 22; i++) {
    G.conf.push({
      x: W / 2 + (Math.random() - 0.5) * W * 0.6,
      y: H * 0.36 + (Math.random() - 0.5) * H * 0.25,
      vx: (Math.random() - 0.5) * 140, vy: -Math.random() * 170 - 40,
      a: Math.random() * 6.28, va: (Math.random() - 0.5) * 10,
      s: 6 + Math.random() * 7, liv: 1.5,
      col: ['#f7c948', '#ef8064', '#7bcbb6', '#fdfbef'][i % 4]
    });
  }
  G.till = G.t + 2.8;
}

function nästaRunda() {
  const n = G.runda + 1;
  if (n >= ANTAL_RUNDOR) {
    G.screen = 'fest';
    G.klar = false;
    G.mode = 'fri';
    G.tray = shuffle(SORTER).slice(0, 4);
    G.vanster = []; G.hoger = [];
    G.ang = 0;
    layout();
    SND.win();
    speak(ROST.fest, true);
    setTimeout(() => speak(ROST.fri), 2800);
    return;
  }
  G.screen = 'spel';
  nyRunda(n, false);
}

function laggTill(kind, side) {
  if (G.screen !== 'spel' && G.screen !== 'fest') return;
  if (G.klar) return;                       // rundan är klar – låt barnet se att det gick
  side = side || 'h';
  if (G.screen === 'spel' && G.mode === 'gissa') { speak(ROST.last, true); SND.over(); return; }
  if (G.screen === 'spel' && side === 'v') { speak(ROST.last, true); SND.over(); return; }
  const arr = side === 'v' ? G.vanster : G.hoger;
  if (arr.length >= 10) return;
  arr.push(kind);
  SND.lagg();
  speak(SAKER[kind].namn.toLowerCase());

  if (G.screen === 'spel' && G.mode === 'balans') {
    const wl = vikt(G.vanster), wr = vikt(G.hoger);
    rondLagda++;
    if (wr > wl) {
      G.over++;
      report('hint');
      G.wrongT = 1.1;
      SND.over();
      if (G.t - G.tungSagd > 3.2) { G.tungSagd = G.t; speak(ROST.tungt); }
      if (G.over >= 2) G.hint = true;
    }
  }
}

function taBort(side, idx) {
  if (G.screen !== 'spel' && G.screen !== 'fest') return;
  if (G.klar) return;
  if (G.screen === 'spel' && (G.mode === 'gissa' || side === 'v')) return;
  const arr = side === 'v' ? G.vanster : G.hoger;
  if (idx < 0 || idx >= arr.length) return;
  arr.splice(idx, 1);
  SND.plock();
}

function gissa(side) {
  if (G.screen !== 'spel' || G.mode !== 'gissa' || G.gissat) return;
  const wl = vikt(G.vanster), wr = vikt(G.hoger);
  G.gissat = side;
  G.gissRatt = (wl > wr && side === 'v') || (wr > wl && side === 'h');
  report('round_done', G.gissRatt ? 100 : 0);
  G.stjarnor = Math.min(ANTAL_RUNDOR, G.stjarnor + 1);
  SND.giss();
  G.till = G.t + 4.4;   // rösten hinner säga både "rätt" och vilken skål som vägde mest
  setTimeout(() => {
    if (G.screen !== 'spel' || !G.gissat) return;
    speak(G.gissRatt ? ROST.ratt : ROST.tank, true);
    setTimeout(() => {
      if (G.screen !== 'spel' || !G.gissat) return;
      speak(wl > wr ? ROST.vansterMest : ROST.hogerMest, true);
    }, 1250);
  }, 950);
}

function update(dt) {
  G.t += dt;
  if (G.wrongT > 0) G.wrongT = Math.max(0, G.wrongT - dt);

  // bommen följer vikten
  let mal = 0;
  const wl = vikt(G.vanster), wr = vikt(G.hoger);
  if (G.mode === 'gissa' && !G.gissat && G.screen === 'spel') mal = 0;
  // tyngre höger skål ⇒ positiv vinkel ⇒ höger ände ner (canvas vrider medurs)
  else mal = clamp((wr - wl) * 0.115, -0.30, 0.30);
  G.ang += (mal - G.ang) * Math.min(1, dt * 7);
  if (Math.abs(mal) < 0.0005 && !G.drag) G.ang = Math.sin(G.t * 1.1) * 0.012;
  G.ang = clamp(G.ang, -0.32, 0.32);

  if (G.screen === 'spel' && G.mode === 'balans' && !G.klar) {
    if (wr > 0 && wl === wr) {
      G.jamnT += dt;
      if (G.jamnT > 0.45) klarRunda();
    } else G.jamnT = 0;
    if (G.t - G.fragaT > 20 && !G.hint) { G.hint = true; report('hint'); }   // står det still: visa de lätta sakerna
  }

  if (G.till && G.t > G.till) {
    G.till = 0;
    if (G.screen === 'spel') nästaRunda();
  }

  for (let i = G.conf.length - 1; i >= 0; i--) {
    const c = G.conf[i];
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 320 * dt;
    c.a += c.va * dt; c.liv -= dt;
    if (c.liv <= 0) G.conf.splice(i, 1);
  }
}

/* ---------------- pek ---------------- */
function hit(x, y) {
  for (let i = G.hits.length - 1; i >= 0; i--) {
    const h = G.hits[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

function overSkal(x, y, side) {
  const p = panGeom(side);
  return Math.abs(x - p.cx) < p.w * 0.78 && y > p.rimY - p.h * 1.4 && y < p.rimY + p.h * 1.2;
}

function onDown(x, y) {
  audio();
  const h = hit(x, y);
  if (!h) return;
  if (h.kind === 'knapp') {
    SND.knapp();
    if (h.id === 'start') start();
    else if (h.id === 'igen') {
      G.screen = 'intro'; G.stjarnor = 0; G.vanster = []; G.hoger = []; G.tray = [];
      G.klar = false; G.gissat = null; G.till = 0; G.ang = 0;
      layout();
      speak(ROST.intro, true);
    }
    return;
  }
  if (h.kind === 'skal') { gissa(h.side); return; }
  if (h.kind === 'sak') { taBort(h.side, h.idx); return; }
  if (h.kind === 'kort') {
    G.drag = { i: h.i, x: x, y: y, sx: x, sy: y, moved: false };
    SND.lyft();
  }
}

function onMove(x, y) {
  const d = G.drag;
  if (!d) return;
  d.x = x; d.y = y;
  if (Math.abs(x - d.sx) + Math.abs(y - d.sy) > 10) d.moved = true;
}

function onUp(x, y) {
  const d = G.drag;
  if (!d) return;
  G.drag = null;
  const kind = G.tray[d.i];
  if (!kind) return;
  if (!d.moved) { laggTill(kind, 'h'); return; }
  if (overSkal(x, y, 'h')) laggTill(kind, 'h');
  else if (overSkal(x, y, 'v')) laggTill(kind, 'v');
}

cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  const r = cv.getBoundingClientRect();
  onDown(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointermove', (e) => {
  if (!G.drag) return;
  e.preventDefault();
  const r = cv.getBoundingClientRect();
  onMove(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointerup', (e) => {
  const r = cv.getBoundingClientRect();
  onUp(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointercancel', (e) => {
  const r = cv.getBoundingClientRect();
  onUp(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------------- loop ---------------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  try {
    update(dt);
    if (W !== window.innerWidth || H !== window.innerHeight) resize();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    G.hits = [];
    drawBakgrund();
    if (G.screen === 'intro') drawIntro();
    else if (G.screen === 'spel') drawSpel();
    else drawFest();
    for (const c of G.conf) {
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(c.a);
      ctx.globalAlpha = Math.min(1, c.liv);
      ctx.fillStyle = c.col;
      ctx.fillRect(-c.s / 2, -c.s / 2, c.s, c.s * 0.6);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  } catch (e) {
    window.__errs.push(e.message);
  }
  requestAnimationFrame(frame);
}

/* ---------------- start ---------------- */
resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));

// provläge för granskning: ?prov=2 (runda 3) eller ?prov=fest — bara för skärmbilder
(function () {
  const m = /[?&]prov=([a-z0-9]+)/i.exec(location.search || '');
  if (!m) return;
  const v = m[1];
  if (v === 'fest') {
    G.screen = 'fest'; G.stjarnor = ANTAL_RUNDOR;
    G.vanster = ['apple', 'kotte']; G.hoger = ['pinne', 'bar', 'apple'];
    G.tray = ['sten', 'apple', 'bar', 'kotte'];
    layout();
  } else if (/^[0-5]$/.test(v)) {
    G.screen = 'spel'; G.stjarnor = +v;
    nyRunda(+v, true);
  }
})();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
requestAnimationFrame(frame);

/* ---------------- testkrok ---------------- */
window.__bv = {
  state() {
    return {
      screen: G.screen, runda: G.runda, mode: G.mode,
      vanster: G.vanster.slice(), hoger: G.hoger.slice(),
      wl: vikt(G.vanster), wr: vikt(G.hoger),
      ang: +G.ang.toFixed(3), stjarnor: G.stjarnor, klar: G.klar,
      gissat: G.gissat, ratt: G.gissRatt, tray: G.tray.slice(),
      hits: G.hits.map(h => h.id),
      punkter: G.hits.map(h => ({ id: h.id, x: Math.round(h.cx != null ? h.cx : h.x + h.w / 2), y: Math.round(h.cy != null ? h.cy : h.y + h.h / 2) })), errs: window.__errs.slice(), size: [W, H]
    };
  },
  start() { start(); return this.state(); },
  lagg(kind, side) { laggTill(kind, side || 'h'); return this.state(); },
  taBort(side, idx) { taBort(side, idx); return this.state(); },
  gissa(side) { gissa(side); return this.state(); },
  spola(sek) { G.t += sek; if (G.till) G.till = Math.min(G.till, G.t - 0.01); return this.state(); },
  nästa() { nästaRunda(); return this.state(); },
  fest() {
    G.screen = 'fest'; G.klar = false;
    G.vanster = ['apple', 'kotte']; G.hoger = ['pinne', 'bar', 'apple'];
    G.tray = shuffle(SORTER).slice(0, 4); G.ang = 0; layout(); return this.state();
  },
  tap(x, y) { onDown(x, y); onUp(x, y); return this.state(); }
};