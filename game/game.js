'use strict';
/* Pasar Malam — Spot the Difference
   Original game: every scene is drawn twice from the same code. The right-hand
   picture flips exactly 7 details, listed in each level's `diffs` array with
   the click target (x, y, radius) for that detail. Fully offline, no assets. */

const W = 600, H = 450;
const $ = (id) => document.getElementById(id);
const cvA = $('cvA'), cvB = $('cvB');
const ctxA = cvA.getContext('2d'), ctxB = cvB.getContext('2d');

/* ---------- deterministic rng so both pictures match ---------- */
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/* ---------- drawing helpers ---------- */
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function circ(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } }
function ell(c, x, y, rx, ry, fill) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } }
function poly(c, pts, fill) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, color, width) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = color; c.lineWidth = width || 3; c.lineCap = 'round'; c.stroke();
}
function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}
function text(c, str, x, y, size, color, align, weight) {
  c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle';
  c.font = (weight || 800) + ' ' + size + 'px "Trebuchet MS","Segoe UI",sans-serif';
  c.fillText(str, x, y);
}
function star(c, x, y, r, color, rot) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r, a = (rot || -Math.PI / 2) + i * Math.PI / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fillStyle = color; c.fill();
}
function stars(c, seed, n, ymax, t) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * ymax, s = 1 + r() * 2.2;
    c.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t / 700 + i * 1.7));
    circ(c, x, y, s, '#fff6d8');
  }
  c.globalAlpha = 1;
}
/* string of festival bulbs between two points; `skip` hides one bulb index */
function bulbString(c, x1, y1, x2, y2, sag, n, colors, skip, t) {
  c.beginPath(); c.moveTo(x1, y1);
  c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
  c.strokeStyle = 'rgba(20,12,40,.75)'; c.lineWidth = 2; c.stroke();
  for (let i = 1; i < n; i++) {
    const u = i / n;
    const x = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * (x1 + x2) / 2 + u * u * x2;
    const y = (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * (Math.max(y1, y2) + sag) + u * u * y2;
    if (i === skip) continue;
    const col = colors[i % colors.length];
    const glow = 0.75 + 0.25 * Math.sin(t / 300 + i * 2.1);
    c.globalAlpha = 0.28 * glow; circ(c, x, y + 7, 11, col); c.globalAlpha = 1;
    line(c, x, y, x, y + 4, '#241543', 2);
    circ(c, x, y + 8, 5, col); circ(c, x - 1.5, y + 6, 1.6, 'rgba(255,255,255,.9)');
  }
}
function lantern(c, x, y, color, s) {
  s = s || 1;
  line(c, x, y - 26 * s, x, y - 12 * s, '#241543', 2);
  ell(c, x, y, 15 * s, 17 * s, color);
  c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1.6;
  for (const dx of [-8, 0, 8]) { c.beginPath(); c.ellipse(x, y, Math.abs(dx) * s + 3, 17 * s, 0, 0, Math.PI * 2); c.stroke(); }
  rr(c, x - 6 * s, y - 20 * s, 12 * s, 5 * s, 2); c.fillStyle = '#8a5a1d'; c.fill();
  line(c, x, y + 17 * s, x, y + 27 * s, '#d94f30', 3);
}
function person(c, x, y, s, shirt, skin, hair, opts) {
  opts = opts || {};
  // legs / skirt
  if (opts.skirt) poly(c, [[x - 13 * s, y], [x + 13 * s, y], [x + 8 * s, y - 30 * s], [x - 8 * s, y - 30 * s]], opts.skirt);
  else { line(c, x - 5 * s, y - 26 * s, x - 7 * s, y, opts.pants || '#33415e', 8 * s);
         line(c, x + 5 * s, y - 26 * s, x + 8 * s, y, opts.pants || '#33415e', 8 * s); }
  // body
  rr(c, x - 13 * s, y - 58 * s, 26 * s, 34 * s, 9 * s); c.fillStyle = shirt; c.fill();
  // arms
  const ay = opts.armUp ? y - 66 * s : y - 32 * s;
  line(c, x - 12 * s, y - 52 * s, x - 22 * s, opts.armUp ? y - 70 * s : y - 30 * s, skin, 7 * s);
  line(c, x + 12 * s, y - 52 * s, x + 22 * s, ay, skin, 7 * s);
  // head + hair
  circ(c, x, y - 70 * s, 13 * s, skin);
  c.beginPath(); c.arc(x, y - 73 * s, 13 * s, Math.PI * 1.02, Math.PI * 1.98); c.fillStyle = hair; c.fill();
  if (opts.bun) circ(c, x + 11 * s, y - 80 * s, 6 * s, hair);
  if (opts.hat) { ell(c, x, y - 80 * s, 20 * s, 5 * s, opts.hat); rr(c, x - 11 * s, y - 94 * s, 22 * s, 14 * s, 5 * s); c.fillStyle = opts.hat; c.fill(); }
  circ(c, x - 4.5 * s, y - 69 * s, 1.7 * s, '#26202e'); circ(c, x + 4.5 * s, y - 69 * s, 1.7 * s, '#26202e');
  c.beginPath(); c.arc(x, y - 65 * s, 5 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  c.strokeStyle = '#8a4b2a'; c.lineWidth = 1.8 * s; c.stroke();
  circ(c, x - 8 * s, y - 64 * s, 3 * s, 'rgba(255,120,130,.55)');
  circ(c, x + 8 * s, y - 64 * s, 3 * s, 'rgba(255,120,130,.55)');
}
function cat(c, x, y, s, color) {
  ell(c, x, y, 20 * s, 12 * s, color);                       // body
  circ(c, x + 18 * s, y - 10 * s, 11 * s, color);            // head
  poly(c, [[x + 10 * s, y - 18 * s], [x + 13 * s, y - 28 * s], [x + 18 * s, y - 19 * s]], color);
  poly(c, [[x + 20 * s, y - 19 * s], [x + 26 * s, y - 27 * s], [x + 28 * s, y - 16 * s]], color);
  c.beginPath(); c.moveTo(x - 18 * s, y - 2 * s);
  c.quadraticCurveTo(x - 34 * s, y - 16 * s, x - 28 * s, y - 30 * s);
  c.strokeStyle = color; c.lineWidth = 6 * s; c.lineCap = 'round'; c.stroke();
  circ(c, x + 21 * s, y - 11 * s, 1.8 * s, '#26202e');
  line(c, x + 26 * s, y - 6 * s, x + 33 * s, y - 7 * s, 'rgba(255,255,255,.8)', 1.4);
  line(c, x + 26 * s, y - 4 * s, x + 33 * s, y - 2 * s, 'rgba(255,255,255,.8)', 1.4);
}
function awning(c, x, y, w, h, colA, colB) {
  const n = Math.round(w / 26);
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 2 ? colA : colB;
    c.beginPath();
    c.moveTo(x + i * w / n, y); c.lineTo(x + (i + 1) * w / n, y);
    c.lineTo(x + (i + 1) * w / n + 7, y + h); c.lineTo(x + i * w / n - 7, y + h);
    c.closePath(); c.fill();
    c.beginPath(); c.arc(x + (i + 0.5) * w / n, y + h, w / n / 2, 0, Math.PI); c.fill();
  }
}
function crate(c, x, y, w, h, fruit, leaf) {
  rr(c, x, y, w, h, 4); c.fillStyle = '#9c6526'; c.fill();
  c.strokeStyle = 'rgba(70,40,8,.55)'; c.lineWidth = 2;
  for (let i = 1; i < 3; i++) line(c, x + 3, y + i * h / 3, x + w - 3, y + i * h / 3, 'rgba(70,40,8,.45)', 2);
  const cols = Math.floor(w / 22);
  for (let i = 0; i < cols; i++) {
    const fx = x + 14 + i * 22;
    circ(c, fx, y - 4, 11, fruit); circ(c, fx - 3, y - 8, 3.4, 'rgba(255,255,255,.55)');
    if (leaf) ell(c, fx + 5, y - 14, 6, 3, '#3f9e4d');
  }
}
function tree(c, x, y, s, dark) {
  poly(c, [[x - 7 * s, y], [x + 7 * s, y], [x + 3 * s, y - 60 * s], [x - 3 * s, y - 60 * s]], '#5d3a17');
  const cols = dark ? ['#14532d', '#166534', '#15803d'] : ['#2f9e44', '#37b24d', '#40c057'];
  circ(c, x, y - 92 * s, 40 * s, cols[0]); circ(c, x - 32 * s, y - 70 * s, 29 * s, cols[1]);
  circ(c, x + 32 * s, y - 70 * s, 29 * s, cols[1]); circ(c, x, y - 78 * s, 33 * s, cols[2]);
}

/* ================= LEVEL 1 : Warung Kopi Senja ================= */
function drawWarung(c, R, t) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, '#3b2a7a'], [0.45, '#b34a7d'], [0.72, '#ff8a5c'], [1, '#ffb26b']]);
  c.fillRect(0, 0, W, H);
  stars(c, 11, 46, 150, t);
  circ(c, 512, 74, 30, '#ffd98a'); circ(c, 512, 74, 42, 'rgba(255,217,138,.22)');
  // distant hills + mosque dome silhouette
  poly(c, [[0, 252], [90, 196], [190, 238], [300, 200], [420, 244], [520, 206], [600, 240], [600, 300], [0, 300]], '#5b3a7d');
  c.fillStyle = '#4a2d6b';
  rr(c, 34, 214, 74, 44, 3); c.fill();
  c.beginPath(); c.arc(71, 214, 30, Math.PI, 0); c.fill();
  line(c, 71, 184, 71, 166, '#4a2d6b', 4); circ(c, 71, 162, 5, '#ffd98a');
  rr(c, 118, 178, 12, 80, 3); c.fill(); poly(c, [[114, 178], [134, 178], [124, 156]], '#4a2d6b');
  // ground
  c.fillStyle = grad(c, 0, 300, 0, H, [[0, '#7a4a35'], [1, '#54301f']]); c.fillRect(0, 300, W, 150);
  const r = rng(7);
  for (let i = 0; i < 60; i++) ell(c, r() * W, 312 + r() * 130, 8 + r() * 16, 3 + r() * 3, 'rgba(0,0,0,.14)');

  bulbString(c, -6, 58, 300, 30, 46, 13, ['#ffb52e', '#ff5d73', '#22c8a5', '#ffe9b8'], -1, t);
  bulbString(c, 300, 30, 606, 66, 46, 13, ['#22c8a5', '#ffe9b8', '#ffb52e', '#ff5d73'], -1, t);

  // stall body
  rr(c, 128, 196, 344, 176, 8); c.fillStyle = '#8a5a33'; c.fill();
  for (let i = 0; i < 8; i++) line(c, 128 + i * 49, 200, 128 + i * 49, 368, 'rgba(60,32,10,.35)', 3);
  rr(c, 146, 214, 308, 96, 6); c.fillStyle = '#ffe3b3'; c.fill();          // warm interior
  rr(c, 146, 214, 308, 96, 6); c.fillStyle = grad(c, 0, 214, 0, 310, [[0, 'rgba(255,170,60,.0)'], [1, 'rgba(255,140,40,.35)']]); c.fill();
  // shelves with jars & bottles
  for (const sy of [240, 272]) {
    rr(c, 158, sy + 16, 130, 6, 2); c.fillStyle = '#7c4a21'; c.fill();
    const cols = ['#ff5d73', '#22c8a5', '#ffb52e', '#7c5cff', '#ff8a3d', '#37b24d'];
    for (let i = 0; i < 6; i++) {
      const jx = 168 + i * 21;
      rr(c, jx, sy - 6, 15, 22, 4); c.fillStyle = cols[(i + (sy > 250 ? 2 : 0)) % 6]; c.fill();
      rr(c, jx + 2, sy - 11, 11, 6, 2); c.fillStyle = '#5d3a17'; c.fill();
      circ(c, jx + 4, sy + 2, 2.4, 'rgba(255,255,255,.65)');
    }
  }
  // hanging menu board inside
  rr(c, 382, 222, 58, 66, 5); c.fillStyle = '#274156'; c.fill();
  text(c, 'MENU', 411, 236, 13, '#ffe9b8');
  for (let i = 0; i < 4; i++) { line(c, 390, 250 + i * 10, 420, 250 + i * 10, 'rgba(255,255,255,.75)', 3);
    text(c, '5k', 432, 250 + i * 10, 9, '#ffd98a'); }

  // vendor behind counter  (diff: shirt colour)
  person(c, 330, 322, 1.05, R ? '#ff5d9e' : '#0ea5a4', '#c98a5a', '#26202e', { hat: '#7c4a21' });
  // counter
  rr(c, 118, 310, 364, 20, 6); c.fillStyle = '#a06a35'; c.fill();
  rr(c, 118, 326, 364, 46, 6); c.fillStyle = '#6f4520'; c.fill();
  for (let i = 0; i < 6; i++) { rr(c, 140 + i * 58, 334, 42, 30, 4); c.fillStyle = 'rgba(255,220,160,.14)'; c.fill(); }
  // kettle + steam  (diff: steam swirls)
  ell(c, 408, 300, 22, 15, '#c7d2e0'); circ(c, 408, 286, 6, '#8fa3ba');
  poly(c, [[426, 296], [446, 284], [448, 294], [428, 304]], '#aebfd2');
  c.beginPath(); c.arc(390, 292, 11, Math.PI * 0.6, Math.PI * 1.7);
  c.strokeStyle = '#8fa3ba'; c.lineWidth = 5; c.stroke();
  const swirls = R ? 1 : 3;
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3.4; c.lineCap = 'round';
  for (let i = 0; i < swirls; i++) {
    const sx = 442 + i * 2, ph = Math.sin(t / 420 + i * 2) * 3;
    c.beginPath(); c.moveTo(sx, 278);
    c.bezierCurveTo(sx - 8 + ph, 262, sx + 9 + ph, 250, sx - 2 + ph, 234); c.stroke();
  }
  // cups & snack jars on counter
  for (const [cx, col] of [[196, '#ff5d73'], [232, '#22c8a5'], [268, '#ffb52e']]) {
    rr(c, cx, 292, 24, 18, 4); c.fillStyle = col; c.fill();
    ell(c, cx + 12, 292, 12, 4, '#5d3a17');
    c.beginPath(); c.arc(cx + 27, 301, 6, -1.2, 1.2); c.strokeStyle = col; c.lineWidth = 4; c.stroke();
  }
  rr(c, 150, 276, 34, 34, 6); c.fillStyle = 'rgba(210,235,255,.75)'; c.fill();
  for (let i = 0; i < 7; i++) circ(c, 158 + (i % 3) * 10, 300 - Math.floor(i / 3) * 10, 6, '#e8b04b');
  rr(c, 148, 268, 38, 9, 4); c.fillStyle = '#d94f30'; c.fill();

  // roof + awning
  poly(c, [[104, 200], [300, 128], [496, 200], [472, 200], [300, 142], [128, 200]], '#5d3a6e');
  awning(c, 116, 196, 368, 26, '#ff5d73', '#fff1d6');
  // sign  (diff: wording)
  rr(c, 218, 96, 164, 42, 10); c.fillStyle = R ? '#0e7490' : '#b91c4d'; c.fill();
  c.strokeStyle = '#ffe9b8'; c.lineWidth = 3; rr(c, 224, 102, 152, 30, 7); c.stroke();
  text(c, R ? 'WARUNG TEH' : 'WARUNG KOPI', 300, 118, 21, '#fff7e8');
  line(c, 244, 96, 252, 78, '#3a2a18', 3); line(c, 356, 96, 348, 78, '#3a2a18', 3);
  // cat on roof  (diff: present / absent)
  if (!R) cat(c, 452, 168, 0.95, '#f59e42');
  else { circ(c, 452, 172, 4, 'rgba(0,0,0,.15)'); }

  // lanterns  (diff: middle lantern colour)
  lantern(c, 96, 150, '#ff5d73', 1);
  lantern(c, 300, 66, R ? '#7c5cff' : '#ffb52e', 1.05);
  lantern(c, 504, 150, '#22c8a5', 1);

  // clock post  (diff: time shown)
  line(c, 528, 372, 528, 238, '#4a3220', 8);
  circ(c, 528, 216, 27, '#fff7e8'); c.beginPath(); c.arc(528, 216, 27, 0, Math.PI * 2);
  c.strokeStyle = '#7c4a21'; c.lineWidth = 5; c.stroke();
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6;
    circ(c, 528 + Math.sin(a) * 20, 216 - Math.cos(a) * 20, i % 3 ? 1.8 : 3, '#7c4a21'); }
  const hh = R ? 9 : 6, mm = R ? 2 : 10;
  line(c, 528, 216, 528 + Math.sin(hh * Math.PI / 6) * 13, 216 - Math.cos(hh * Math.PI / 6) * 13, '#26202e', 4.5);
  line(c, 528, 216, 528 + Math.sin(mm * Math.PI / 6) * 19, 216 - Math.cos(mm * Math.PI / 6) * 19, '#d94f30', 3.4);
  circ(c, 528, 216, 3.4, '#26202e');

  // customer on stool + guitar
  rr(c, 176, 388, 46, 10, 4); c.fillStyle = '#7c4a21'; c.fill();
  line(c, 184, 398, 180, 428, '#5d3a17', 6); line(c, 214, 398, 218, 428, '#5d3a17', 6);
  person(c, 199, 404, 0.98, '#7c5cff', '#a96b3f', '#17121f', { bun: true, skirt: '#ff8a3d' });
  c.save(); c.translate(96, 398); c.rotate(0.5);
  ell(c, 0, 8, 19, 23, '#c47b3a'); ell(c, 0, -8, 14, 16, '#d98d47'); circ(c, 0, 0, 7, '#4a2c10');
  rr(c, -4, -52, 8, 42, 3); c.fillStyle = '#7c4a21'; c.fill(); c.restore();
  // second customer standing
  person(c, 492, 430, 1.0, '#37b24d', '#8a5a35', '#26202e', {});
  rr(c, 508, 372, 20, 15, 4); c.fillStyle = '#ffb52e'; c.fill(); ell(c, 518, 372, 10, 3.4, '#5d3a17');

  // flower pots  (diff: flower colour, left pot)
  for (const [px, col] of [[66, R ? '#4dabff' : '#ff5d73'], [540, '#ffb52e']]) {
    poly(c, [[px - 20, 404], [px + 20, 404], [px + 14, 438], [px - 14, 438]], '#b5542c');
    rr(c, px - 22, 396, 44, 11, 4); c.fillStyle = '#cf683c'; c.fill();
    for (let i = -2; i <= 2; i++) {
      line(c, px, 398, px + i * 11, 372 - Math.abs(i) * -4, '#2f7d3a', 3);
      for (let p = 0; p < 5; p++) { const a = p * Math.PI * 2 / 5;
        circ(c, px + i * 11 + Math.cos(a) * 6, 366 - Math.abs(i) * 3 + Math.sin(a) * 6, 5.4, col); }
      circ(c, px + i * 11, 366 - Math.abs(i) * 3, 4, '#ffe9b8');
    }
  }
  tree(c, 556, 330, 0.8, true); tree(c, 40, 322, 0.7, true);
}

/* ================= LEVEL 2 : Pasar Malam Meriah ================= */
function drawPasar(c, R, t) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, '#0d0a33'], [0.55, '#2a1c6e'], [0.8, '#5b2a7d'], [1, '#7d3568']]);
  c.fillRect(0, 0, W, H);
  stars(c, 23, 90, 240, t);
  // moon  (diff: crescent vs full)
  if (R) { circ(c, 66, 62, 26, '#fff3c4'); circ(c, 58, 54, 5, '#ead9a0'); circ(c, 74, 72, 4, '#ead9a0'); }
  else { circ(c, 66, 62, 26, '#fff3c4'); circ(c, 80, 54, 22, '#14104a'); }
  circ(c, 66, 62, 40, 'rgba(255,243,196,.13)');

  // ferris wheel (right)
  const fx = 428, fy = 196, fr = 128;
  line(c, fx, fy, fx - 74, 392, '#3d2a6e', 11); line(c, fx, fy, fx + 74, 392, '#3d2a6e', 11);
  line(c, fx - 52, 330, fx + 52, 330, '#3d2a6e', 6);
  c.beginPath(); c.arc(fx, fy, fr, 0, Math.PI * 2); c.strokeStyle = '#8b7bff'; c.lineWidth = 6; c.stroke();
  c.beginPath(); c.arc(fx, fy, fr - 26, 0, Math.PI * 2); c.strokeStyle = 'rgba(139,123,255,.55)'; c.lineWidth = 3; c.stroke();
  const cabinCols = ['#ff5d73', '#ffb52e', '#22c8a5', '#4dabff', '#ff8a3d', '#b197fc', '#63e6be', '#ffd43b'];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 - Math.PI / 2;
    const px = fx + Math.cos(a) * fr, py = fy + Math.sin(a) * fr;
    line(c, fx, fy, px, py, 'rgba(180,165,255,.65)', 3);
    // top cabin (i=0) is a difference: its colour
    const col = i === 0 ? (R ? '#22c8a5' : '#ff2e88') : cabinCols[i];
    line(c, px, py, px, py + 10, '#cfc6ff', 3);
    rr(c, px - 17, py + 10, 34, 26, 8); c.fillStyle = col; c.fill();
    rr(c, px - 12, py + 15, 24, 12, 4); c.fillStyle = '#fff3c4'; c.fill();
    circ(c, px - 5, py + 21, 3.4, '#8a5a35'); circ(c, px + 6, py + 21, 3.4, '#c98a5a');
  }
  // hub star (diff: colour)
  star(c, fx, fy, 21, R ? '#4dabff' : '#ffd43b', t / 2600);
  circ(c, fx, fy, 7, '#fff7e8');
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12;
    circ(c, fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, 3.6,
      ['#ffb52e', '#ff5d73', '#22c8a5'][i % 3]); }

  // carousel (left)
  const cx = 140;
  poly(c, [[cx - 96, 236], [cx, 150], [cx + 96, 236]], '#b91c4d');
  for (let i = 0; i < 6; i++) poly(c, [[cx - 96 + i * 32, 236], [cx, 150], [cx - 64 + i * 32, 236]],
    i % 2 ? '#fff1d6' : '#ff5d73');
  line(c, cx, 150, cx, 122, '#cfc6ff', 4);
  // tent flag (diff: colour)
  poly(c, [[cx, 122], [cx + 34, 131], [cx, 141]], R ? '#22c8a5' : '#ffb52e');
  circ(c, cx, 120, 5, '#ffd43b');
  rr(c, cx - 96, 236, 192, 14, 6); c.fillStyle = '#7c2d52'; c.fill();
  for (let i = 0; i < 9; i++) circ(c, cx - 84 + i * 21, 243, 4.6, ['#ffd43b', '#63e6be', '#ff8fab'][i % 3]);
  line(c, cx, 250, cx, 372, '#8b7bff', 9);
  ell(c, cx, 380, 104, 17, '#3d2a6e'); ell(c, cx, 374, 104, 17, '#5b3a9e');
  // carousel horses; middle horse colour is a difference
  const horseCols = ['#fff1d6', R ? '#4dabff' : '#ff8fab', '#ffd43b'];
  [-62, 0, 62].forEach((dx, i) => {
    const hx = cx + dx, hy = 318 + (i === 1 ? -12 : 4);
    line(c, hx, 252, hx, 372, 'rgba(207,198,255,.7)', 3.4);
    ell(c, hx, hy, 27, 14, horseCols[i]);
    poly(c, [[hx + 20, hy - 8], [hx + 36, hy - 26], [hx + 42, hy - 18], [hx + 28, hy + 2]], horseCols[i]);
    circ(c, hx + 38, hy - 21, 2, '#26202e');
    poly(c, [[hx + 18, hy - 22], [hx + 26, hy - 30], [hx + 28, hy - 16]], '#7c2d52');
    line(c, hx - 16, hy + 10, hx - 22, hy + 30, horseCols[i], 7);
    line(c, hx + 14, hy + 10, hx + 24, hy + 28, horseCols[i], 7);
    line(c, hx - 26, hy - 4, hx - 38, hy + 14, '#7c2d52', 6);
    rr(c, hx - 12, hy - 16, 24, 13, 4); c.fillStyle = '#0ea5a4'; c.fill();
  });

  // ground
  c.fillStyle = grad(c, 0, 382, 0, H, [[0, '#33205e'], [1, '#1d1240']]); c.fillRect(0, 382, W, 68);
  const r = rng(31);
  for (let i = 0; i < 40; i++) ell(c, r() * W, 392 + r() * 50, 10 + r() * 18, 3, 'rgba(255,200,120,.10)');

  bulbString(c, -4, 108, 250, 84, 40, 12, ['#ffb52e', '#ff5d73', '#22c8a5'], -1, t);
  bulbString(c, 250, 84, 470, 58, 34, 11, ['#22c8a5', '#ffe9b8', '#ff5d73'], -1, t);

  // food cart centre
  rr(c, 252, 316, 104, 58, 7); c.fillStyle = '#0e7490'; c.fill();
  awning(c, 246, 292, 116, 20, '#ffb52e', '#fff1d6');
  line(c, 258, 316, 258, 292, '#5d3a17', 5); line(c, 350, 316, 350, 292, '#5d3a17', 5);
  rr(c, 262, 276, 84, 22, 7); c.fillStyle = '#b91c4d'; c.fill();
  text(c, 'SATE!', 304, 287, 16, '#fff7e8');
  for (let i = 0; i < 5; i++) { const sx = 270 + i * 17;
    line(c, sx, 348, sx + 5, 322, '#d9a05b', 3);
    for (let k = 0; k < 3; k++) rr(c, sx - 4 + k * 2, 326 + k * 8, 11, 8, 3), c.fillStyle = k % 2 ? '#a85b2a' : '#c97b3f', c.fill(); }
  circ(c, 274, 384, 13, '#26202e'); circ(c, 274, 384, 5, '#cfc6ff');
  circ(c, 336, 384, 13, '#26202e'); circ(c, 336, 384, 5, '#cfc6ff');
  person(c, 304, 372, 0.82, '#ff8a3d', '#a96b3f', '#17121f', { hat: '#fff1d6' });

  // balloon seller (diff: one balloon missing on the right)
  person(c, 74, 438, 0.95, '#4dabff', '#c98a5a', '#26202e', {});
  const balloons = [[44, 300, '#ff5d73'], [74, 282, '#ffb52e'], [104, 300, '#22c8a5'],
                    [58, 326, '#b197fc'], [92, 326, '#ff8a3d']];
  balloons.forEach(([bx, by, col], i) => {
    if (R && i === 1) return;
    line(c, 92, 386, bx, by + 20, 'rgba(255,255,255,.65)', 1.6);
    ell(c, bx, by, 17, 21, col); ell(c, bx - 6, by - 7, 5, 8, 'rgba(255,255,255,.5)');
    poly(c, [[bx - 4, by + 20], [bx + 4, by + 20], [bx, by + 27]], col);
  });
  // cotton candy kid (diff: candy colour)
  person(c, 196, 440, 0.78, '#ffd43b', '#8a5a35', '#17121f', { bun: true, skirt: '#ff5d9e' });
  line(c, 214, 402, 228, 368, '#fff1d6', 3);
  circ(c, 230, 352, 19, R ? '#63e6be' : '#ff8fab'); circ(c, 218, 362, 13, R ? '#63e6be' : '#ff8fab');
  circ(c, 242, 362, 13, R ? '#96f2d7' : '#ffc2d4'); circ(c, 230, 340, 12, R ? '#96f2d7' : '#ffc2d4');
  // strolling couple + kid with sparkler
  person(c, 468, 440, 0.95, '#22c8a5', '#a96b3f', '#26202e', {});
  person(c, 512, 440, 0.92, '#ff5d73', '#c98a5a', '#17121f', { bun: true, skirt: '#7c5cff' });
  person(c, 392, 442, 0.7, '#ffb52e', '#8a5a35', '#26202e', { armUp: true });
  const spx = 414, spy = 382;
  for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9 + t / 900;
    line(c, spx, spy, spx + Math.cos(a) * (10 + (i % 3) * 4), spy + Math.sin(a) * (10 + (i % 3) * 4), '#ffd43b', 2); }
  circ(c, spx, spy, 3.4, '#fff3c4');
  lantern(c, 560, 330, '#ff5d73', 0.9); lantern(c, 34, 196, '#ffb52e', 0.85);
}

/* ================= LEVEL 3 : Kios Buah Segar ================= */
function drawBuah(c, R, t) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, '#7dd3fc'], [0.5, '#bae6fd'], [0.78, '#fef3c7'], [1, '#fde68a']]);
  c.fillRect(0, 0, W, H);
  circ(c, 78, 66, 30, '#ffd43b'); circ(c, 78, 66, 44, 'rgba(255,212,59,.30)');
  for (const [x, y, s] of [[210, 58, 1], [420, 44, 0.8], [528, 92, 0.65]]) {
    ell(c, x, y, 42 * s, 17 * s, 'rgba(255,255,255,.92)');
    ell(c, x - 28 * s, y + 6 * s, 28 * s, 13 * s, 'rgba(255,255,255,.92)');
    ell(c, x + 30 * s, y + 6 * s, 30 * s, 14 * s, 'rgba(255,255,255,.92)');
  }
  // rooftops behind
  poly(c, [[0, 210], [70, 158], [150, 210]], '#b5542c'); rr(c, 16, 210, 118, 70, 3); c.fillStyle = '#f2d5a7'; c.fill();
  poly(c, [[452, 204], [528, 150], [600, 204]], '#9c4a2e'); rr(c, 466, 204, 120, 76, 3); c.fillStyle = '#eecfa3'; c.fill();
  rr(c, 44, 228, 26, 34, 3); c.fillStyle = '#7dd3fc'; c.fill();
  rr(c, 500, 224, 26, 34, 3); c.fillStyle = '#7dd3fc'; c.fill();
  tree(c, 566, 300, 0.95, false); tree(c, 30, 292, 0.8, false);
  // ground
  c.fillStyle = grad(c, 0, 336, 0, H, [[0, '#d9a05b'], [1, '#b57a3a']]); c.fillRect(0, 336, W, 114);
  const r = rng(41);
  for (let i = 0; i < 46; i++) ell(c, r() * W, 346 + r() * 96, 9 + r() * 15, 3, 'rgba(90,50,10,.16)');

  // main stall
  rr(c, 128, 196, 344, 168, 8); c.fillStyle = '#a06a35'; c.fill();
  rr(c, 146, 212, 308, 92, 6); c.fillStyle = '#fff7e0'; c.fill();
  awning(c, 112, 178, 376, 30, '#22c8a5', '#fff7e8');
  poly(c, [[112, 178], [300, 132], [488, 178]], '#0e7490');
  // sign (diff: fruit icon + word)
  rr(c, 206, 96, 188, 40, 10); c.fillStyle = '#15803d'; c.fill();
  c.strokeStyle = '#fef3c7'; c.lineWidth = 3; rr(c, 212, 102, 176, 28, 7); c.stroke();
  text(c, R ? 'BUAH MANIS' : 'BUAH SEGAR', 312, 117, 21, '#fff7e8');
  if (R) { circ(c, 232, 116, 12, '#ff8a3d'); ell(c, 238, 103, 7, 4, '#37b24d'); }
  else { circ(c, 232, 118, 12, '#e03131'); line(c, 232, 107, 236, 99, '#5d3a17', 3); ell(c, 242, 102, 7, 4, '#37b24d'); }

  // hanging banana bunches (diff: right bunch colour)
  for (const [bx, col] of [[176, '#ffd43b'], [424, R ? '#a9e34b' : '#ffd43b']]) {
    line(c, bx, 208, bx, 224, '#5d3a17', 3);
    for (let i = -2; i <= 2; i++) {
      c.beginPath(); c.moveTo(bx, 224);
      c.quadraticCurveTo(bx + i * 13, 244, bx + i * 10, 262 - Math.abs(i) * 4);
      c.strokeStyle = col; c.lineWidth = 9; c.lineCap = 'round'; c.stroke();
    }
  }
  // vendor (diff: hat colour)
  person(c, 300, 330, 1.08, '#ff8a3d', '#a96b3f', '#26202e', { hat: R ? '#e03131' : '#ffd43b' });
  // counter + crates of fruit
  rr(c, 118, 318, 364, 18, 6); c.fillStyle = '#8a5a33'; c.fill();
  rr(c, 118, 334, 364, 40, 6); c.fillStyle = '#6f4520'; c.fill();
  crate(c, 140, 292, 96, 30, '#e03131', true);                 // apples
  crate(c, 252, 292, 96, 30, R ? '#94d82d' : '#ff922b', true); // oranges -> limes (diff)
  crate(c, 364, 292, 96, 30, '#9775fa', false);                // grapes
  for (let i = 0; i < 8; i++) circ(c, 382 + (i % 4) * 18, 282 - Math.floor(i / 4) * 12, 8, '#845ef7');
  // watermelons on the ground
  for (const [mx, my] of [[150, 402], [196, 414], [428, 408]]) {
    ell(c, mx, my, 30, 22, '#2f9e44');
    c.strokeStyle = '#1e6b30'; c.lineWidth = 4;
    for (const dx of [-16, 0, 16]) { c.beginPath(); c.ellipse(mx, my, Math.abs(dx) + 6, 21, 0, 0, Math.PI * 2); c.stroke(); }
  }
  ell(c, 472, 414, 26, 19, '#37b24d');
  poly(c, [[452, 414], [492, 414], [472, 392]], '#ff6b81');
  for (let i = 0; i < 6; i++) circ(c, 462 + (i % 3) * 10, 408 - Math.floor(i / 3) * 7, 1.8, '#26202e');
  // scale (diff: price number)
  line(c, 512, 374, 512, 322, '#495057', 6);
  ell(c, 512, 320, 30, 8, '#adb5bd'); circ(c, 500, 312, 9, '#ff922b'); circ(c, 518, 310, 9, '#e03131');
  circ(c, 512, 356, 21, '#fff7e8'); c.beginPath(); c.arc(512, 356, 21, 0, Math.PI * 2);
  c.strokeStyle = '#495057'; c.lineWidth = 4; c.stroke();
  line(c, 512, 356, 524, 344, '#e03131', 3.4);
  rr(c, 486, 382, 52, 26, 5); c.fillStyle = '#fff7e8'; c.fill();
  text(c, R ? '15rb' : '10rb', 512, 396, 16, '#b91c4d');
  // bicycle with flower basket (diff: basket flowers)
  const bx = 84, by = 404;
  for (const wx of [bx - 34, bx + 36]) {
    c.beginPath(); c.arc(wx, by, 24, 0, Math.PI * 2); c.strokeStyle = '#343a40'; c.lineWidth = 4; c.stroke();
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3;
      line(c, wx, by, wx + Math.cos(a) * 22, by + Math.sin(a) * 22, 'rgba(52,58,64,.5)', 1.6); }
    circ(c, wx, by, 4, '#868e96');
  }
  line(c, bx - 34, by, bx - 2, by - 34, '#0e7490', 5); line(c, bx - 2, by - 34, bx + 30, by - 38, '#0e7490', 5);
  line(c, bx + 30, by - 38, bx + 36, by, '#0e7490', 5); line(c, bx - 2, by - 34, bx + 6, by, '#0e7490', 5);
  line(c, bx + 6, by, bx - 34, by, '#0e7490', 5);
  rr(c, bx - 16, by - 44, 26, 8, 4); c.fillStyle = '#5d3a17'; c.fill();
  line(c, bx + 30, by - 38, bx + 40, by - 52, '#343a40', 4);
  poly(c, [[bx + 26, by - 52], [bx + 58, by - 52], [bx + 52, by - 28], [bx + 32, by - 28]], '#c98a3a');
  if (!R) for (let i = 0; i < 5; i++) circ(c, bx + 34 + i * 6, by - 56 - (i % 2) * 5, 6, ['#ff5d9e', '#ffd43b', '#ff8a3d'][i % 3]);
  // customer with basket + dog (diff: dog collar / spot)
  person(c, 540, 442, 0.95, '#4dabff', '#c98a5a', '#17121f', { bun: true, skirt: '#ffd43b' });
  poly(c, [[516, 412], [552, 412], [546, 442], [522, 442]], '#c98a3a');
  circ(c, 526, 408, 9, '#ff922b'); circ(c, 542, 406, 9, '#e03131');
  const dx = 330, dy = 424;
  ell(c, dx, dy, 26, 15, '#e8c39a'); circ(c, dx + 26, dy - 12, 13, '#e8c39a');
  ell(c, dx + 20, dy - 20, 6, 11, '#b07a45');
  if (R) circ(c, dx - 6, dy - 4, 9, '#8a5a35');                 // spot appears
  line(c, dx - 24, dy - 6, dx - 38, dy - 22, '#e8c39a', 6);
  line(c, dx - 14, dy + 12, dx - 14, dy + 24, '#d9ae7e', 7);
  line(c, dx + 14, dy + 12, dx + 14, dy + 24, '#d9ae7e', 7);
  circ(c, dx + 30, dy - 14, 2.2, '#26202e'); circ(c, dx + 38, dy - 8, 3.4, '#26202e');
  c.beginPath(); c.arc(dx + 18, dy - 2, 9, 0.3, 2.2); c.strokeStyle = '#e03131'; c.lineWidth = 5; c.stroke();
  // bunting
  bulbString(c, 6, 128, 300, 104, 30, 11, ['#ff5d73', '#ffd43b', '#22c8a5', '#4dabff'], -1, t);
  bulbString(c, 300, 104, 594, 130, 30, 11, ['#22c8a5', '#ff8a3d', '#ff5d9e', '#ffd43b'], -1, t);
  crate(c, 236, 404, 88, 30, '#ffd43b', false);
}

/* ================= LEVEL 4 : Dermaga Senja ================= */
function drawDermaga(c, R, t) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, '#312e81'], [0.42, '#9d4edd'], [0.66, '#ff7b54'], [0.78, '#ffb26b'], [1, '#ffcf87']]);
  c.fillRect(0, 0, W, H);
  stars(c, 53, 40, 120, t);
  circ(c, 300, 296, 44, '#ffd98a'); circ(c, 300, 296, 66, 'rgba(255,217,138,.25)');
  // sea
  c.fillStyle = grad(c, 0, 306, 0, H, [[0, '#f59e6b'], [0.25, '#7c5cbf'], [1, '#2b2a6e']]);
  c.fillRect(0, 306, W, 144);
  const r = rng(67);
  for (let i = 0; i < 70; i++) {
    const y = 314 + r() * 128, w = 12 + r() * 34;
    const nearSun = Math.abs((r() * W) - 300) < 90;
    c.globalAlpha = 0.25 + r() * 0.5;
    rr(c, r() * W, y, w, 3, 2); c.fillStyle = nearSun ? '#ffe3a3' : '#cfc6ff'; c.fill();
  }
  c.globalAlpha = 1;
  // sun reflection path
  for (let i = 0; i < 9; i++) {
    const y = 316 + i * 15, w = 26 + i * 9 + Math.sin(t / 500 + i) * 6;
    rr(c, 300 - w / 2, y, w, 5, 3); c.fillStyle = 'rgba(255,217,138,.75)'; c.fill();
  }
  // lighthouse (diff: stripe colour + beam)
  const lx = 516;
  poly(c, [[lx - 30, 330], [lx + 30, 330], [lx + 18, 190], [lx - 18, 190]], '#fff7e8');
  c.save(); c.beginPath();
  c.moveTo(lx - 30, 330); c.lineTo(lx + 30, 330); c.lineTo(lx + 18, 190); c.lineTo(lx - 18, 190);
  c.closePath(); c.clip();
  c.fillStyle = R ? '#0ea5a4' : '#e03131';
  c.fillRect(lx - 34, 214, 68, 26); c.fillRect(lx - 34, 266, 68, 26);
  c.restore();
  rr(c, lx - 24, 176, 48, 16, 4); c.fillStyle = '#343a40'; c.fill();
  rr(c, lx - 15, 148, 30, 30, 4); c.fillStyle = '#ffd43b'; c.fill();
  circ(c, lx, 163, 8, '#fff3c4');
  poly(c, [[lx - 20, 148], [lx + 20, 148], [lx, 126]], '#b91c4d');
  if (!R) { poly(c, [[lx - 12, 156], [lx - 150, 116], [lx - 150, 168], [lx - 12, 172]], 'rgba(255,243,196,.30)'); }
  rr(c, lx - 9, 292, 18, 38, 8); c.fillStyle = '#5d3a17'; c.fill();
  poly(c, [[lx - 52, 344], [lx + 56, 344], [lx + 34, 322], [lx - 34, 322]], '#4a3a5e');

  // big sail boat (diff: sail emblem)
  const bx = 168, by = 322;
  line(c, bx, by - 8, bx, by - 138, '#5d3a17', 6);
  poly(c, [[bx + 6, by - 134], [bx + 6, by - 22], [bx + 84, by - 22]], '#fff7e8');
  poly(c, [[bx - 6, by - 124], [bx - 6, by - 22], [bx - 62, by - 22]], '#ffe3b3');
  if (R) circ(c, bx + 34, by - 66, 17, '#0ea5a4');
  else star(c, bx + 34, by - 66, 19, '#e03131');
  // boat flag (diff: colour)
  poly(c, [[bx, by - 138], [bx + 34, by - 130], [bx, by - 120]], R ? '#ffd43b' : '#22c8a5');
  poly(c, [[bx - 92, by], [bx + 96, by], [bx + 66, by + 34], [bx - 62, by + 34]], '#8a4b2a');
  poly(c, [[bx - 92, by], [bx + 96, by], [bx + 88, by + 12], [bx - 82, by + 12]], '#0e7490');
  text(c, 'KM SENJA', bx - 18, by + 22, 14, '#fff7e8');
  person(c, bx - 34, by + 2, 0.8, '#ffd43b', '#a96b3f', '#26202e', { hat: '#e03131' });
  // small boat right
  const sx = 392, sy = 356;
  line(c, sx, sy, sx, sy - 84, '#5d3a17', 5);
  poly(c, [[sx + 5, sy - 80], [sx + 5, sy - 12], [sx + 52, sy - 12]], '#ffd6e0');
  poly(c, [[sx - 58, sy], [sx + 62, sy], [sx + 42, sy + 24], [sx - 40, sy + 24]], '#b5542c');
  person(c, sx - 18, sy + 2, 0.68, '#4dabff', '#8a5a35', '#17121f', { bun: true });

  // pier foreground
  poly(c, [[0, 450], [0, 398], [330, 384], [430, 450]], '#6f4520');
  for (let i = 0; i < 7; i++) line(c, 8 + i * 52, 402 - i * 2, 44 + i * 56, 450, 'rgba(40,20,4,.4)', 4);
  for (const px of [36, 150, 264]) { rr(c, px, 392, 14, 58, 4); c.fillStyle = '#54301f'; c.fill(); }
  bulbString(c, 8, 330, 210, 312, 26, 9, ['#ffb52e', '#ff5d73', '#ffe9b8'], -1, t);
  line(c, 14, 398, 14, 330, '#4a3220', 7); line(c, 204, 390, 204, 312, '#4a3220', 7);
  lantern(c, 14, 352, '#ffb52e', 0.9); lantern(c, 204, 336, '#ff5d73', 0.9);

  // fisherman (diff: caught fish on the line)
  person(c, 282, 402, 0.95, '#0ea5a4', '#8a5a35', '#26202e', { hat: '#ffd43b', armUp: true });
  line(c, 302, 348, 372, 300, '#5d3a17', 4);
  line(c, 372, 300, 372, 356, 'rgba(255,255,255,.8)', 1.8);
  if (!R) {
    ell(c, 372, 368, 9, 16, '#63e6be');
    poly(c, [[372, 382], [360, 396], [384, 396]], '#22c8a5');
    circ(c, 369, 360, 2.2, '#26202e');
  } else circ(c, 372, 360, 4, 'rgba(255,255,255,.5)');
  // crates + bucket (diff: bucket colour)
  crate(c, 60, 408, 84, 28, '#a5d8ff', false);
  for (let i = 0; i < 4; i++) { ell(c, 78 + i * 18, 404, 11, 6, '#74c0fc');
    poly(c, [[88 + i * 18, 404], [96 + i * 18, 398], [96 + i * 18, 410]], '#4dabff'); }
  poly(c, [[164, 404], [200, 404], [194, 438], [170, 438]], R ? '#ff5d9e' : '#ffd43b');
  ell(c, 182, 404, 18, 5, R ? '#e64980' : '#f08c00');
  // cat waiting for fish
  cat(c, 228, 420, 0.85, '#495057');
  // seagulls (diff: one gull missing)
  const gulls = [[120, 92], [196, 66], [268, 104], [356, 74], [428, 112]];
  gulls.forEach(([gx, gy], i) => {
    if (R && i === 2) return;
    const flap = Math.sin(t / 380 + i * 1.9) * 5;
    c.beginPath(); c.moveTo(gx - 17, gy + flap);
    c.quadraticCurveTo(gx - 6, gy - 8, gx, gy);
    c.quadraticCurveTo(gx + 6, gy - 8, gx + 17, gy + flap);
    c.strokeStyle = '#fff7e8'; c.lineWidth = 3.4; c.lineCap = 'round'; c.stroke();
  });
  // distant island + palm
  ell(c, 84, 308, 78, 13, '#5b3a7d');
  line(c, 60, 302, 70, 258, '#4a2d5e', 6);
  for (let i = 0; i < 6; i++) { const a = -0.4 - i * 0.42;
    c.beginPath(); c.moveTo(70, 258);
    c.quadraticCurveTo(70 + Math.cos(a) * 30, 258 + Math.sin(a) * 26 - 8, 70 + Math.cos(a) * 46, 258 + Math.sin(a) * 34 + 12);
    c.strokeStyle = '#2f7d5a'; c.lineWidth = 5; c.lineCap = 'round'; c.stroke(); }
}

/* ================= level definitions ================= */
const LEVELS = [
  { title: 'Warung Kopi Senja', sub: 'Coffee stall at dusk', draw: drawWarung,
    diffs: [
      { x: 300, y: 117, r: 52, label: 'Papan nama warung berubah' },
      { x: 300, y: 66,  r: 34, label: 'Warna lampion tengah' },
      { x: 452, y: 160, r: 40, label: 'Kucing di atap hilang' },
      { x: 330, y: 278, r: 40, label: 'Warna baju penjual kopi' },
      { x: 528, y: 216, r: 38, label: 'Jam menunjukkan waktu lain' },
      { x: 66,  y: 382, r: 40, label: 'Warna bunga di pot kiri' },
      { x: 442, y: 256, r: 40, label: 'Uap ceret berkurang' },
    ] },
  { title: 'Pasar Malam Meriah', sub: 'The night-market fair', draw: drawPasar,
    diffs: [
      { x: 428, y: 86,  r: 40, label: 'Warna kabin teratas bianglala' },
      { x: 428, y: 196, r: 36, label: 'Warna bintang di tengah bianglala' },
      { x: 66,  y: 62,  r: 38, label: 'Bulan sabit jadi bulan penuh' },
      { x: 157, y: 131, r: 34, label: 'Warna bendera tenda komidi' },
      { x: 140, y: 306, r: 42, label: 'Warna kuda komidi putar' },
      { x: 74,  y: 282, r: 38, label: 'Satu balon hilang' },
      { x: 230, y: 352, r: 38, label: 'Warna permen kapas' },
    ] },
  { title: 'Kios Buah Segar', sub: 'Fresh-fruit stall in the morning', draw: drawBuah,
    diffs: [
      { x: 300, y: 116, r: 56, label: 'Papan nama kios berubah' },
      { x: 424, y: 242, r: 40, label: 'Pisang kanan masih hijau' },
      { x: 300, y: 252, r: 40, label: 'Warna topi penjual buah' },
      { x: 300, y: 296, r: 46, label: 'Jeruk berubah jadi jeruk nipis' },
      { x: 512, y: 388, r: 42, label: 'Harga di timbangan naik' },
      { x: 126, y: 346, r: 40, label: 'Bunga di keranjang sepeda hilang' },
      { x: 324, y: 420, r: 42, label: 'Anjing punya bercak baru' },
    ] },
  { title: 'Dermaga Senja', sub: 'Sunset at the fishing pier', draw: drawDermaga,
    diffs: [
      { x: 516, y: 240, r: 46, label: 'Garis menara suar & cahayanya' },
      { x: 202, y: 256, r: 42, label: 'Lambang di layar perahu' },
      { x: 184, y: 194, r: 34, label: 'Warna bendera perahu' },
      { x: 372, y: 368, r: 38, label: 'Ikan hasil pancingan hilang' },
      { x: 182, y: 420, r: 38, label: 'Warna ember ikan' },
      { x: 268, y: 104, r: 38, label: 'Satu camar hilang' },
      { x: 516, y: 160, r: 40, label: 'Sorot lampu menara suar padam' },
    ] },
];

/* ================= game state ================= */
const state = {
  level: 0, score: 0, best: 0, sound: true,
  found: new Set(), mistakes: 0, hints: 3, hintIdx: -1, hintUntil: 0,
  startedAt: 0, elapsedBefore: 0, playing: false, finishedLevels: new Set(),
  cross: { panel: 0, x: W / 2, y: H / 2, visible: false },
  ripples: [], confetti: [],
};
try { state.best = Number(localStorage.getItem('pasar-malam-best') || 0) || 0; } catch (e) { /* file:// may deny */ }

const els = {
  level: $('hudLevel'), score: $('hudScore'), time: $('hudTime'), best: $('hudBest'),
  title: $('levelTitle'), sub: $('levelSub'), remaining: $('remainingNum'), dots: $('dots'),
  tabs: $('levelTabs'), toast: $('toast'), hint: $('btnHint'), hintLeft: $('hintLeft'),
  overlay: $('overlay'), ovTitle: $('ovTitle'), ovText: $('ovText'),
  ovStats: $('ovStats'), ovBtn: $('ovBtn'), ovStars: $('ovStars'),
};

function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}
function elapsed() {
  return state.elapsedBefore + (state.playing ? (Date.now() - state.startedAt) / 1000 : 0);
}
function toast(msg, kind) {
  els.toast.textContent = msg;
  els.toast.className = 'toast' + (kind ? ' ' + kind : '');
}
function refreshHud() {
  const lv = LEVELS[state.level];
  els.level.textContent = (state.level + 1) + ' / ' + LEVELS.length;
  els.score.textContent = state.score;
  els.best.textContent = Math.max(state.best, state.score);
  els.title.textContent = 'Level ' + (state.level + 1) + ' — ' + lv.title;
  els.sub.textContent = lv.sub + ' · klik titik yang berbeda di gambar mana pun';
  const left = lv.diffs.length - state.found.size;
  els.remaining.textContent = left;
  els.dots.innerHTML = lv.diffs.map((_, i) =>
    '<i class="' + (state.found.has(i) ? 'found' : '') + '"></i>').join('');
  els.hintLeft.textContent = state.hints;
  els.hint.disabled = state.hints <= 0 || !state.playing;
  [...els.tabs.children].forEach((b, i) => {
    b.className = i === state.level ? 'active' : (state.finishedLevels.has(i) ? 'done' : '');
    b.textContent = state.finishedLevels.has(i) && i !== state.level ? '✓' : String(i + 1);
  });
}

/* ================= sound (WebAudio, generated) ================= */
let audio = null;
function tone(freq, at, dur, type, vol) {
  if (!state.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    const t0 = audio.currentTime + (at || 0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.16, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(audio.destination); o.start(t0); o.stop(t0 + dur + 0.05);
  } catch (e) { /* no audio device */ }
}
const sfx = {
  found() { [659, 880, 1318].forEach((f, i) => tone(f, i * 0.07, 0.28, 'triangle', 0.18)); },
  wrong() { tone(160, 0, 0.22, 'sawtooth', 0.07); tone(120, 0.05, 0.25, 'sawtooth', 0.06); },
  hint() { [1046, 1568].forEach((f, i) => tone(f, i * 0.09, 0.3, 'sine', 0.14)); },
  win() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.13, 0.42, 'triangle', 0.18)); },
  click() { tone(740, 0, 0.08, 'triangle', 0.08); },
};

/* ================= flow ================= */
function startLevel(i, keepScore) {
  state.level = i;
  state.found = new Set(); state.mistakes = 0; state.hints = 3;
  state.hintIdx = -1; state.ripples = []; state.confetti = [];
  state.elapsedBefore = 0; state.startedAt = Date.now(); state.playing = true;
  state.cross = { panel: 0, x: W / 2, y: H / 2, visible: false };
  if (!keepScore) state.score = 0;
  els.overlay.hidden = true;
  toast('Level ' + (i + 1) + ': ' + LEVELS[i].title + ' — temukan 7 perbedaan!');
  refreshHud();
}
function finishLevel() {
  state.playing = false;
  state.elapsedBefore = elapsed();
  state.finishedLevels.add(state.level);
  const secs = Math.round(state.elapsedBefore);
  const bonus = Math.max(0, 300 - secs * 2) + state.hints * 25;
  state.score += bonus;
  if (state.score > state.best) {
    state.best = state.score;
    try { localStorage.setItem('pasar-malam-best', String(state.best)); } catch (e) { /* ignore */ }
  }
  const stars = state.mistakes === 0 && state.hints === 3 ? 3
    : (state.mistakes <= 3 ? 2 : 1);
  els.ovStars.innerHTML = [1, 2, 3].map(i =>
    '<span class="' + (i <= stars ? '' : 'off') + '">★</span>').join('');
  const last = state.level === LEVELS.length - 1;
  els.ovTitle.textContent = last ? '🎉 Semua level selesai!' : 'Level selesai!';
  els.ovText.textContent = last
    ? 'Kamu menemukan semua 28 perbedaan di pasar malam. Hebat!'
    : 'Semua 7 perbedaan ketemu. Bonus kecepatan +' + bonus + ' poin.';
  els.ovStats.innerHTML =
    '<div><small>SKOR</small><strong>' + state.score + '</strong></div>' +
    '<div><small>WAKTU</small><strong>' + fmtTime(secs) + '</strong></div>' +
    '<div><small>SALAH KLIK</small><strong>' + state.mistakes + '</strong></div>';
  els.ovBtn.textContent = last ? 'Main lagi dari awal ↺' : 'Level berikutnya →';
  els.overlay.hidden = false;
  els.ovBtn.focus();
  sfx.win();
  burstConfetti();
  refreshHud();
}
function burstConfetti() {
  const cols = ['#ffb52e', '#ff5d73', '#22c8a5', '#4dabff', '#ffd43b', '#ff8fab'];
  for (let i = 0; i < 130; i++) {
    state.confetti.push({
      x: Math.random() * W, y: -20 - Math.random() * 160,
      vx: (Math.random() - 0.5) * 1.6, vy: 1.6 + Math.random() * 2.6,
      s: 5 + Math.random() * 7, rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3, col: cols[i % cols.length],
    });
  }
}

/* ================= picking ================= */
function pick(x, y) {
  if (!state.playing) return;
  const lv = LEVELS[state.level];
  let hit = -1, bestD = Infinity;
  lv.diffs.forEach((d, i) => {
    if (state.found.has(i)) return;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r && dist < bestD) { bestD = dist; hit = i; }
  });
  if (hit >= 0) {
    state.found.add(hit);
    state.score += 100;
    if (state.hintIdx === hit) state.hintIdx = -1;
    sfx.found();
    const left = lv.diffs.length - state.found.size;
    toast('✓ Ketemu: ' + lv.diffs[hit].label + ' (+100)' +
      (left ? ' — sisa ' + left + ' lagi!' : ''), 'good');
    refreshHud();
    if (left === 0) setTimeout(finishLevel, 650);
  } else {
    state.mistakes++;
    state.score = Math.max(0, state.score - 25);
    state.ripples.push({ x, y, at: performance.now() });
    sfx.wrong();
    toast('✗ Bukan di situ. Skor −25, coba bandingkan lagi pelan-pelan.', 'bad');
    refreshHud();
  }
}
function canvasPos(ev, canvas) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
}
for (const [canvas, panel] of [[cvA, 0], [cvB, 1]]) {
  canvas.addEventListener('pointerdown', (ev) => {
    const p = canvasPos(ev, canvas);
    state.cross = { panel, x: p.x, y: p.y, visible: false };
    pick(p.x, p.y);
  });
  canvas.addEventListener('focus', () => { state.cross.panel = panel; state.cross.visible = true; });
}
document.addEventListener('keydown', (ev) => {
  const step = ev.shiftKey ? 6 : 18;
  const k = ev.key;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(k) &&
      (document.activeElement === cvA || document.activeElement === cvB)) ev.preventDefault();
  if (k === 'ArrowLeft') state.cross.x = Math.max(8, state.cross.x - step);
  else if (k === 'ArrowRight') state.cross.x = Math.min(W - 8, state.cross.x + step);
  else if (k === 'ArrowUp') state.cross.y = Math.max(8, state.cross.y - step);
  else if (k === 'ArrowDown') state.cross.y = Math.min(H - 8, state.cross.y + step);
  else if ((k === 'Enter' || k === ' ') &&
           (document.activeElement === cvA || document.activeElement === cvB)) {
    pick(state.cross.x, state.cross.y); return;
  } else if (k === 'h' || k === 'H') { useHint(); return; }
  else if (k === 'r' || k === 'R') { startLevel(state.level, true); return; }
  else return;
  state.cross.visible = true;
});
function useHint() {
  if (!state.playing || state.hints <= 0) return;
  const lv = LEVELS[state.level];
  const open = lv.diffs.map((_, i) => i).filter(i => !state.found.has(i));
  if (!open.length) return;
  state.hints--;
  state.hintIdx = open[Math.floor(Math.random() * open.length)];
  state.hintUntil = performance.now() + 2400;
  state.score = Math.max(0, state.score - 50);
  sfx.hint();
  toast('💡 Lingkaran kuning menunjukkan satu perbedaan (−50).', '');
  refreshHud();
}
$('btnHint').addEventListener('click', useHint);
$('btnRestart').addEventListener('click', () => { sfx.click(); startLevel(state.level, true); });
$('btnSound').addEventListener('click', (ev) => {
  state.sound = !state.sound;
  ev.currentTarget.textContent = state.sound ? '🔊 Suara / Sound: ON' : '🔇 Suara / Sound: OFF';
  ev.currentTarget.setAttribute('aria-pressed', String(state.sound));
  if (state.sound) sfx.click();
});
els.ovBtn.addEventListener('click', () => {
  sfx.click();
  if (state.level === LEVELS.length - 1) { state.finishedLevels.clear(); startLevel(0, false); }
  else startLevel(state.level + 1, true);
});
LEVELS.forEach((lv, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.title = lv.title; b.setAttribute('aria-label', 'Level ' + (i + 1) + ': ' + lv.title);
  b.addEventListener('click', () => { sfx.click(); startLevel(i, true); });
  els.tabs.appendChild(b);
});

/* ================= rendering ================= */
function drawMarkers(c, t) {
  const lv = LEVELS[state.level];
  for (const i of state.found) {
    const d = lv.diffs[i];
    const pulse = 1 + Math.sin(t / 260 + i) * 0.05;
    c.beginPath(); c.arc(d.x, d.y, d.r * 0.72 * pulse, 0, Math.PI * 2);
    c.strokeStyle = '#22ff9a'; c.lineWidth = 5; c.stroke();
    c.beginPath(); c.arc(d.x, d.y, d.r * 0.72 * pulse, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.8; c.stroke();
    const bx = d.x + d.r * 0.55, by = d.y - d.r * 0.55;
    circ(c, bx, by, 13, '#0f9d63');
    c.beginPath(); c.arc(bx, by, 13, 0, Math.PI * 2); c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.stroke();
    line(c, bx - 6, by, bx - 1.5, by + 5, '#fff', 3.4);
    line(c, bx - 1.5, by + 5, bx + 7, by - 6, '#fff', 3.4);
  }
  if (state.hintIdx >= 0 && t < state.hintUntil) {
    const d = lv.diffs[state.hintIdx];
    const rr2 = d.r * (0.85 + 0.18 * Math.sin(t / 130));
    c.beginPath(); c.arc(d.x, d.y, rr2, 0, Math.PI * 2);
    c.strokeStyle = '#ffd43b'; c.lineWidth = 5; c.setLineDash([12, 9]); c.stroke(); c.setLineDash([]);
  }
}
function drawRipples(c, t) {
  state.ripples = state.ripples.filter(rp => t - rp.at < 650);
  for (const rp of state.ripples) {
    const u = (t - rp.at) / 650;
    c.globalAlpha = 1 - u;
    c.beginPath(); c.arc(rp.x, rp.y, 10 + u * 30, 0, Math.PI * 2);
    c.strokeStyle = '#ff5d73'; c.lineWidth = 4; c.stroke();
    line(c, rp.x - 9, rp.y - 9, rp.x + 9, rp.y + 9, '#ff5d73', 5);
    line(c, rp.x + 9, rp.y - 9, rp.x - 9, rp.y + 9, '#ff5d73', 5);
    c.globalAlpha = 1;
  }
}
function drawCross(c, panel) {
  if (!state.cross.visible || state.cross.panel !== panel || !state.playing) return;
  const { x, y } = state.cross;
  c.beginPath(); c.arc(x, y, 22, 0, Math.PI * 2);
  c.strokeStyle = '#ffd43b'; c.lineWidth = 3.4; c.setLineDash([7, 6]); c.stroke(); c.setLineDash([]);
  line(c, x - 30, y, x - 12, y, '#ffd43b', 3); line(c, x + 12, y, x + 30, y, '#ffd43b', 3);
  line(c, x, y - 30, x, y - 12, '#ffd43b', 3); line(c, x, y + 12, x, y + 30, '#ffd43b', 3);
  circ(c, x, y, 3, '#ffd43b');
}
function drawConfetti(c) {
  if (!state.confetti.length) return;
  state.confetti = state.confetti.filter(p => p.y < H + 30);
  for (const p of state.confetti) {
    p.x += p.vx; p.y += p.vy; p.rot += p.vr;
    c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
    c.fillStyle = p.col; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
    c.restore();
  }
}
let lastHudSec = -1;
function frame(t) {
  const lv = LEVELS[state.level];
  lv.draw(ctxA, false, t); drawMarkers(ctxA, t); drawRipples(ctxA, t); drawCross(ctxA, 0);
  lv.draw(ctxB, true, t); drawMarkers(ctxB, t); drawRipples(ctxB, t); drawCross(ctxB, 1);
  drawConfetti(ctxA); drawConfetti(ctxB);
  const sec = Math.floor(elapsed());
  if (sec !== lastHudSec) { lastHudSec = sec; els.time.textContent = fmtTime(sec); }
  requestAnimationFrame(frame);
}
startLevel(0, false);
requestAnimationFrame(frame);
