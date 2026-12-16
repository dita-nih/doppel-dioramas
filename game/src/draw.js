// The Postcard Twins painter: one giant illustrated subject per postcard.
// Both panels run the same code; the right panel applies each difference
// mutation through mutations.js. A postcard is painted back to front: sky,
// distant ridge, ground band, fifteen large props around the edges, the
// giant hero subject dead centre, then paper grain, the perforated stamp
// corner and postmark — identical on both panels. Every mutation is drawn
// giant: beams switch, outlines swap, postmarks land, weather turns.
import { PANEL_H, PANEL_W } from './scenes.js';
import { applyMutation } from './mutations.js';
import { makeRng } from './rng.js';

export const PANEL_SCALE_X = 608 / PANEL_W;
export const PANEL_SCALE_Y = 584 / PANEL_H;

const FONT = 'system-ui, "Segoe UI", sans-serif';
const INK = '#26304a';

/** Vertical linear gradient between two colours. */
export function verticalGradient(ctx, y0, y1, top, bottom) {
  const grad = ctx.createLinearGradient(0, y0, 0, y1);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  return grad;
}

/** Trace a rounded rectangle path. */
export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/** Lighten (positive) or darken (negative) a #rrggbb colour. */
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp((n >> 16) + amount * 255);
  const g = clamp(((n >> 8) & 255) + amount * 255);
  const b = clamp((n & 255) + amount * 255);
  return `rgb(${r},${g},${b})`;
}

function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function tri(ctx, x1, y1, x2, y2, x3, y3, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fill();
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function line(ctx, x1, y1, x2, y2, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** Soft ground shadow; the shadow mutation stretches it long and dark. */
export function drawSoftShadow(ctx, x, y, w, long) {
  ctx.save();
  ctx.globalAlpha = long ? 0.5 : 0.28;
  ctx.fillStyle = '#101828';
  ctx.beginPath();
  ctx.ellipse(x + (long ? w * 0.45 : 0), y, long ? w * 1.25 : w * 0.62, w * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Face variants: 0 smile, 1 gasp, 2 flat stare. */
export function drawFace(ctx, x, y, r, face) {
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x - r * 0.36, y - r * 0.14, r * 0.11, 0, Math.PI * 2);
  ctx.arc(x + r * 0.36, y - r * 0.14, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.6, r * 0.1);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (face === 0) ctx.arc(x, y + r * 0.08, r * 0.42, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (face === 1) ctx.arc(x, y + r * 0.34, r * 0.2, 0, Math.PI * 2);
  else { ctx.moveTo(x - r * 0.34, y + r * 0.36); ctx.lineTo(x + r * 0.34, y + r * 0.36); }
  ctx.stroke();
}

/** Pattern overlay clipped to the current path: 0 stripes, 1 dots, 2 checks. */
function patternFill(ctx, pattern, x, y, w, h, color) {
  ctx.save();
  ctx.clip();
  ctx.fillStyle = color;
  if (pattern === 0) {
    for (let px = x - h; px < x + w; px += 14) {
      ctx.save();
      ctx.translate(px, y);
      ctx.rotate(0.5);
      ctx.fillRect(0, -h * 0.2, 6, h * 1.5);
      ctx.restore();
    }
  } else if (pattern === 1) {
    for (let py = y + 6; py < y + h; py += 15) {
      for (let px = x + 6; px < x + w; px += 15) {
        ctx.beginPath();
        ctx.arc(px + ((py / 15) % 2) * 7, py, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    for (let py = y; py < y + h; py += 14) {
      for (let px = x; px < x + w; px += 14) {
        if (((px - x) / 14 + (py - y) / 14) % 2 < 1) ctx.fillRect(px, py, 14, 14);
      }
    }
  }
  ctx.restore();
}

/** Window row: `lit` of ten windows glow warm, the rest stay dark. */
function windowRow(ctx, x, y, w, h, lit, frame) {
  const cols = 5;
  const rows = 2;
  const cw = w / cols;
  const ch = h / rows;
  for (let i = 0; i < cols * rows; i += 1) {
    const wx = x + (i % cols) * cw + cw * 0.18;
    const wy = y + Math.floor(i / cols) * ch + ch * 0.18;
    rect(ctx, wx, wy, cw * 0.64, ch * 0.64, i < lit ? '#ffe66d' : shade(frame, -0.22));
    ctx.strokeStyle = 'rgba(38,48,74,0.5)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(wx, wy, cw * 0.64, ch * 0.64);
  }
}

/** Big sign board with bold text, sized to read at thumbnail scale. */
export function drawSignBoard(ctx, x, y, text, fontSize, boardColor) {
  ctx.save();
  ctx.font = `900 ${fontSize}px ${FONT}`;
  const w = ctx.measureText(text).width + fontSize * 1.1;
  const h = fontSize * 1.7;
  ctx.fillStyle = boardColor;
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.restore();
  return w;
}

/** Light cone for the beam mutation: a giant translucent wedge. */
function drawBeam(ctx, x, y, angle, length, spread) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const grad = ctx.createLinearGradient(0, 0, length, 0);
  grad.addColorStop(0, 'rgba(255,240,170,0.95)');
  grad.addColorStop(1, 'rgba(255,240,170,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(length, -length * spread);
  ctx.lineTo(length, length * spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Weather overlay for the weather mutation: 1 rain streaks, 2 snow dots. */
function drawWeather(ctx, weather) {
  if (!weather) return;
  ctx.save();
  if (weather === 1) {
    ctx.strokeStyle = 'rgba(190,225,255,0.85)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 42; i += 1) {
      const x = 24 + ((i * 67) % 512);
      const y = 30 + ((i * 43) % 300);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 9, y + 26);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    for (let i = 0; i < 46; i += 1) {
      const x = 20 + ((i * 59) % 520);
      const y = 26 + ((i * 47) % 320);
      ctx.beginPath();
      ctx.arc(x, y, 3 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Postmark overlay for the stamp mutation: 1 ring postmark, 2 star postmark. */
function drawPostmark(ctx, x, y, stamp, scale) {
  if (!stamp) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.18);
  ctx.scale(scale, scale);
  ctx.strokeStyle = 'rgba(38,48,74,0.88)';
  ctx.fillStyle = 'rgba(38,48,74,0.88)';
  if (stamp === 1) {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = `900 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AIR', 0, -7);
    ctx.fillText('MAIL', 0, 8);
  } else {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? 32 : 14;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.font = `900 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 0, 1);
  }
  ctx.restore();
}

/** Accessory variants: 0 none, 1 hat, 2 bow/scarf. Drawn at head anchor. */
function drawAccessory(ctx, x, y, r, accessory, color) {
  if (accessory === 1) {
    rect(ctx, x - r * 0.62, y - r * 0.86, r * 1.24, r * 0.2, shade(color, -0.15));
    rect(ctx, x - r * 0.4, y - r * 1.28, r * 0.8, r * 0.46, color);
  } else if (accessory === 2) {
    tri(ctx, x, y - r * 0.72, x - r * 0.55, y - r * 1.05, x - r * 0.5, y - r * 0.45, '#ef476f');
    tri(ctx, x, y - r * 0.72, x + r * 0.55, y - r * 1.05, x + r * 0.5, y - r * 0.45, '#ef476f');
    circle(ctx, x, y - r * 0.72, r * 0.16, '#ffd166');
  }
}

/** Glow halo for the glow mutation. */
function drawGlow(ctx, x, y, r, on, color) {
  ctx.save();
  const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
  grad.addColorStop(0, on ? 'rgba(255,230,140,0.95)' : 'rgba(255,255,255,0.25)');
  grad.addColorStop(1, 'rgba(255,230,140,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, x, y, r * 0.22, on ? '#fff3b0' : shade(color, 0.1));
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Giant hero subjects. Local box roughly x -58..58, y -62..62,        */
/* painted at hero scale 2.6 so the subject fills the postcard.        */
/* ------------------------------------------------------------------ */

function heroLighthouse(ctx, v, t) {
  if (v.beam) drawBeam(ctx, 0, -44, -0.12 + Math.sin(t / 40) * 0.05, 210, 0.16);
  tri(ctx, -34, 62, 34, 62, 22, 30, '#5b6770');
  tri(ctx, -22, 62, -6, 38, 12, 62, '#78858f');
  // Striped tower, pattern mutation restyles the bands.
  ctx.beginPath();
  ctx.moveTo(-13, 34); ctx.lineTo(-9, -34); ctx.lineTo(9, -34); ctx.lineTo(13, 34);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = v.color === '#ffffff' ? '#e63946' : v.color;
  for (let i = 0; i < 3; i += 1) ctx.fillRect(-14, -30 + i * 22, 28, 11);
  if (v.pattern === 1) { ctx.fillStyle = 'rgba(38,48,74,0.35)'; for (let y = -28; y < 34; y += 10) for (let x = -10; x < 12; x += 10) { ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill(); } }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-13, 34); ctx.lineTo(-9, -34); ctx.lineTo(9, -34); ctx.lineTo(13, 34);
  ctx.closePath(); ctx.stroke();
  rect(ctx, -8, -48, 16, 15, v.beam ? '#ffe66d' : '#8a94a6');
  ctx.strokeRect(-8, -48, 16, 15);
  tri(ctx, -12, -48, 12, -48, 0, -60, v.color);
  rect(ctx, -4, 18, 8, 16, INK);
  if (v.altShape) { tri(ctx, 13, 34, 26, 62, 8, 62, '#5b6770'); circle(ctx, 20, 44, 5, '#ffffff'); }
}

function heroWhale(ctx, v, t) {
  const bob = Math.sin(t / 30) * 1.5;
  ctx.translate(0, bob);
  if (v.altShape) {
    // Tail fluke raised high out of the water.
    ctx.beginPath();
    ctx.moveTo(-52, 34);
    ctx.quadraticCurveTo(-30, -6, 6, -16);
    ctx.quadraticCurveTo(40, -22, 52, 6);
    ctx.quadraticCurveTo(56, 26, 40, 36);
    ctx.quadraticCurveTo(0, 48, -52, 34);
    ctx.closePath();
  } else {
    // Full body arc breaching.
    ctx.beginPath();
    ctx.moveTo(-56, 30);
    ctx.quadraticCurveTo(-40, -34, 4, -40);
    ctx.quadraticCurveTo(46, -42, 56, -8);
    ctx.quadraticCurveTo(60, 22, 38, 34);
    ctx.quadraticCurveTo(-4, 48, -56, 30);
    ctx.closePath();
  }
  ctx.fillStyle = v.color;
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(2, 40, 52, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  // Tail.
  if (v.altShape) {
    tri(ctx, -48, 28, -64, -4, -38, 8, shade(v.color, -0.12));
    tri(ctx, -48, 28, -68, 34, -42, 20, shade(v.color, -0.12));
  } else {
    tri(ctx, -52, 24, -66, 2, -42, 10, shade(v.color, -0.12));
    tri(ctx, -52, 24, -68, 42, -40, 28, shade(v.color, -0.12));
  }
  // Spout.
  ctx.strokeStyle = '#caf0f8'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(18, -38);
    ctx.quadraticCurveTo(18 + i * 9, -54, 18 + i * 15, -50);
    ctx.stroke();
  }
  drawFace(ctx, 34, -8, 13, v.face);
  ellipse(ctx, 6, 26, 16, 7, shade(v.color, -0.18));
  drawAccessory(ctx, 34, -20, 13, v.accessory, '#ef476f');
}

function heroTrain(ctx, v, t) {
  const cars = Math.max(2, Math.min(6, v.count - 1));
  const bob = Math.sin(t / 9) * 0.5;
  ctx.translate(0, bob);
  if (v.beam) drawBeam(ctx, 52, 8, 0.06, 90, 0.2);
  // Smoke.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 3; i += 1) circle(ctx, 34 - i * 8, -34 - i * 8, 7 + i * 2.4, 'rgba(255,255,255,0.9)');
  // Cars behind the engine; the count mutation adds or removes cars.
  for (let i = 0; i < cars; i += 1) {
    const x = 16 - i * 19;
    rect(ctx, x - 9, -6, 17, 24, i % 2 ? shade(v.color, 0.12) : v.color);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x - 9, -6, 17, 24);
    rect(ctx, x - 6, -2, 11, 9, v.lit > i + 2 ? '#ffe66d' : '#bde0fe');
    circle(ctx, x - 4, 22, 4.6, INK); circle(ctx, x + 4, 22, 4.6, INK);
  }
  // Engine.
  rect(ctx, 22, -12, 30, 30, v.color);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(22, -12, 30, 30);
  rect(ctx, 26, -26, 16, 16, shade(v.color, -0.15));
  ctx.strokeRect(26, -26, 16, 16);
  rect(ctx, 29, -23, 10, 9, '#bde0fe');
  rect(ctx, 44, -22, 6, 12, INK);
  circle(ctx, 54, 6, 5, v.beam ? '#ffe66d' : '#8a94a6');
  tri(ctx, 52, 18, 62, 26, 50, 26, INK);
  circle(ctx, 30, 24, 6.4, INK); circle(ctx, 46, 24, 6.4, INK);
  circle(ctx, 30, 24, 2.4, '#ffffff'); circle(ctx, 46, 24, 2.4, '#ffffff');
  drawSignBoard(ctx, -28, -32, v.sign, 9, '#26304a');
  rect(ctx, -62, 28, 124, 4, '#3a3a3a');
  for (let x = -60; x < 62; x += 10) rect(ctx, x, 32, 5, 3, '#6b4f3a');
  if (v.altShape) { tri(ctx, 22, -26, 42, -26, 32, -36, '#ffd166'); }
}

function heroBalloon(ctx, v, t) {
  const sway = Math.sin(t / 46) * 2;
  ctx.translate(sway, Math.sin(t / 60) * 1.6);
  ctx.beginPath();
  if (v.altShape) {
    ctx.moveTo(0, -58);
    ctx.quadraticCurveTo(34, -44, 30, -12);
    ctx.quadraticCurveTo(26, 12, 8, 22);
    ctx.lineTo(-8, 22);
    ctx.quadraticCurveTo(-26, 12, -30, -12);
    ctx.quadraticCurveTo(-34, -44, 0, -58);
  } else {
    ctx.ellipse(0, -20, 36, 38, 0, 0, Math.PI * 2);
  }
  ctx.fillStyle = v.color;
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = -2; i <= 2; i += 1) ctx.fillRect(i * 14 - 3.5, -60, 7, 84);
  if (v.pattern === 1) { ctx.fillStyle = 'rgba(38,48,74,0.3)'; for (let y = -52; y < 22; y += 13) for (let x = -30; x < 32; x += 13) { ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill(); } }
  if (v.pattern === 2) { ctx.fillStyle = 'rgba(38,48,74,0.22)'; for (let y = -58; y < 24; y += 12) ctx.fillRect(-38, y, 76, 5); }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  line(ctx, -10, 20, -8, 38, INK, 2); line(ctx, 10, 20, 8, 38, INK, 2);
  rect(ctx, -11, 38, 22, 15, '#8a5a3b');
  ctx.strokeRect(-11, 38, 22, 15);
  drawFace(ctx, 0, -18, 15, v.face);
  drawAccessory(ctx, 0, -32, 15, v.accessory, '#ffd166');
}

function heroWindmill(ctx, v, t) {
  tri(ctx, -20, 58, 20, 58, 8, -18, '#f4f1de');
  tri(ctx, -20, 58, -8, -18, 8, -18, '#e9e4cf');
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-20, 58); ctx.lineTo(-8, -18); ctx.lineTo(8, -18); ctx.lineTo(20, 58); ctx.closePath(); ctx.stroke();
  rect(ctx, -6, 34, 12, 24, v.color);
  windowRow(ctx, -9, -8, 18, 20, v.lit, '#f4f1de');
  tri(ctx, -13, -18, 13, -18, 0, -30, v.color);
  // Blades: the direction mutation rotates the cross.
  ctx.save();
  ctx.translate(0, -26);
  ctx.rotate(v.direction * Math.PI / 4 + Math.sin(t / 90) * 0.04);
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.rotate(i * Math.PI / 2);
    rect(ctx, -3.4, -52, 6.8, 52, INK);
    rect(ctx, 3.4, -52, 11, 30, v.color);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.strokeRect(3.4, -52, 11, 30);
    ctx.restore();
  }
  ctx.restore();
  circle(ctx, 0, -26, 6, '#ffd166');
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -26, 6, 0, Math.PI * 2); ctx.stroke();
  if (v.altShape) { tri(ctx, -20, 58, -34, 58, -20, 40, '#e9e4cf'); }
}

function heroShip(ctx, v, t) {
  const bob = Math.sin(t / 36) * 1.4;
  ctx.translate(0, bob);
  ctx.save();
  if (v.flip) ctx.scale(-1, 1);
  // Sails: silhouette swap trades triangles for squares.
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  line(ctx, -4, 22, -4, -54, '#5b3a29', 4);
  line(ctx, 26, 22, 26, -40, '#5b3a29', 3.4);
  if (v.altShape) {
    rect(ctx, -4, -52, 26, 26, '#ffffff'); ctx.strokeRect(-4, -52, 26, 26);
    rect(ctx, -4, -22, 30, 24, v.color); ctx.strokeRect(-4, -22, 30, 24);
    rect(ctx, 26, -38, 18, 20, '#ffffff'); ctx.strokeRect(26, -38, 18, 20);
  } else {
    tri(ctx, -4, -54, -4, -26, 24, -26, '#ffffff');
    tri(ctx, -4, -22, -4, 8, 28, 8, v.color);
    tri(ctx, 26, -40, 26, -16, 44, -16, '#ffffff');
    tri(ctx, -4, -50, -4, -28, -26, -28, shade(v.color, 0.15));
  }
  // Flag on the mast; count mutation adds pennants.
  for (let i = 0; i < Math.min(4, v.count - 2); i += 1) {
    tri(ctx, -4, -54 + i * 7, 10, -51 + i * 7, -4, -48 + i * 7, i % 2 ? '#ffd166' : '#ef476f');
  }
  ctx.restore();
  // Hull.
  ctx.beginPath();
  ctx.moveTo(-52, 22); ctx.lineTo(52, 22); ctx.lineTo(38, 44); ctx.lineTo(-34, 44);
  ctx.closePath();
  ctx.fillStyle = v.color;
  ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  rect(ctx, -52, 22, 104, 6, shade(v.color, -0.2));
  windowRow(ctx, -34, 30, 68, 10, v.lit, v.color);
  if (v.reflect) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.translate(0, 96);
    ctx.scale(1, -0.5);
    ctx.fillStyle = v.color;
    ctx.beginPath();
    ctx.moveTo(-52, 22); ctx.lineTo(52, 22); ctx.lineTo(38, 44); ctx.lineTo(-34, 44);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function heroVolcano(ctx, v, t) {
  tri(ctx, -58, 58, 58, 58, 0, -34, '#6b4f3a');
  tri(ctx, -58, 58, 0, -34, -14, 58, '#7d5f47');
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-58, 58); ctx.lineTo(0, -34); ctx.lineTo(58, 58); ctx.closePath(); ctx.stroke();
  ellipse(ctx, 0, -34, 13, 5.5, '#e63946');
  ellipse(ctx, 0, -34, 8, 3.4, '#ffb703');
  // Lava flows; pattern mutation reroutes them.
  ctx.strokeStyle = '#fb8500'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -32); ctx.quadraticCurveTo(-12, -8, -20, 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, -32); ctx.quadraticCurveTo(14, -4, v.pattern === 1 ? 30 : 20, 30); ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-4, -32); ctx.quadraticCurveTo(-12, -8, -20, 24); ctx.stroke();
  // Smoke: weather mutation turns clear puffs into an ash storm.
  const puff = v.weather === 1 ? 'rgba(90,90,100,0.95)' : 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 3; i += 1) circle(ctx, -4 + i * 7, -48 - i * 7, 7 + i * 2.6, puff);
  if (v.weather === 2) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 8; i += 1) circle(ctx, -30 + i * 9, -44 + (i % 3) * 6, 2.4, 'rgba(255,255,255,0.9)'); }
  // Village huts at the base; lit windows mutation lights them.
  for (let i = 0; i < 3; i += 1) {
    const x = -38 + i * 34;
    rect(ctx, x - 9, 44, 18, 14, '#f4f1de');
    tri(ctx, x - 11, 44, x + 11, 44, x, 34, v.color);
    rect(ctx, x - 3.4, 48, 6.8, 6.8, v.lit > i * 3 ? '#ffe66d' : '#8a94a6');
  }
  if (v.altShape) { tri(ctx, 0, -34, 16, 10, 30, 58, '#7d5f47'); }
}

function heroBridge(ctx, v, t) {
  // Deck with arch, towers and a row of lanterns.
  ctx.fillStyle = v.color;
  ctx.beginPath();
  ctx.moveTo(-58, 30);
  ctx.quadraticCurveTo(0, -6, 58, 30);
  ctx.lineTo(58, 42);
  ctx.quadraticCurveTo(0, 8, -58, 42);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  rect(ctx, -34, -38, 13, 76, shade(v.color, -0.12));
  rect(ctx, 21, -38, 13, 76, shade(v.color, -0.12));
  ctx.strokeRect(-34, -38, 13, 76); ctx.strokeRect(21, -38, 13, 76);
  tri(ctx, -37, -38, -18, -38, -27.5, -50, '#ffd166');
  tri(ctx, 18, -38, 37, -38, 27.5, -50, '#ffd166');
  windowRow(ctx, -33, -30, 11, 34, v.lit, v.color);
  windowRow(ctx, 22, -30, 11, 34, v.lit, v.color);
  // Lanterns along the deck; count mutation changes their number.
  const lanterns = Math.max(3, Math.min(8, v.count));
  for (let i = 0; i < lanterns; i += 1) {
    const x = -48 + i * (96 / (lanterns - 1));
    const y = 22 - Math.sin((i / (lanterns - 1)) * Math.PI) * 14;
    line(ctx, x, y - 12, x, y - 4, INK, 2);
    drawGlow(ctx, x, y, 11, v.glow, '#ffd166');
    circle(ctx, x, y, 4.6, i % 2 ? '#ef476f' : '#ffd166');
  }
  drawSignBoard(ctx, 0, -58, v.sign, 11, '#26304a');
  if (v.reflect) {
    ctx.save(); ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < lanterns; i += 1) { const x = -48 + i * (96 / (lanterns - 1)); ctx.fillRect(x - 2, 50, 4, 9); }
    ctx.restore();
  }
}

function heroFerris(ctx, v, t) {
  const angle = t / 160 + v.direction * 0.4;
  tri(ctx, -30, 58, 0, 2, -6, 58, INK);
  tri(ctx, 30, 58, 0, 2, 6, 58, INK);
  ctx.strokeStyle = v.color; ctx.lineWidth = 4.4;
  ctx.beginPath(); ctx.arc(0, -14, 44, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(0, -14, 34, 0, Math.PI * 2); ctx.stroke();
  const gondolas = Math.max(4, Math.min(9, v.count + 2));
  for (let i = 0; i < gondolas; i += 1) {
    const a = angle + (i / gondolas) * Math.PI * 2;
    const x = Math.cos(a) * 44;
    const y = -14 + Math.sin(a) * 44;
    line(ctx, 0, -14, x, y, 'rgba(255,255,255,0.65)', 2);
    rect(ctx, x - 6.4, y + 2, 12.8, 10, i % 2 ? '#ffd166' : '#ef476f');
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(x - 6.4, y + 2, 12.8, 10);
    circle(ctx, x, y + 7, 2.6, '#ffffff');
  }
  circle(ctx, 0, -14, 7, '#ffd166');
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -14, 7, 0, Math.PI * 2); ctx.stroke();
  drawSignBoard(ctx, 0, 52, v.sign, 11, '#26304a');
}

function heroCastle(ctx, v, t) {
  rect(ctx, -40, -6, 80, 64, '#e9e4cf');
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.strokeRect(-40, -6, 80, 64);
  rect(ctx, -52, -34, 20, 92, '#ddd5ba');
  rect(ctx, 32, -34, 20, 92, '#ddd5ba');
  ctx.strokeRect(-52, -34, 20, 92); ctx.strokeRect(32, -34, 20, 92);
  tri(ctx, -55, -34, -29, -34, -42, -54, v.color);
  tri(ctx, 29, -34, 55, -34, 42, -54, v.color);
  tri(ctx, -16, -6, 16, -6, 0, -26, v.color);
  // Flags: count mutation changes pennant count, flip mirrors them.
  const flags = Math.max(1, Math.min(4, v.count - 2));
  for (let i = 0; i < flags; i += 1) {
    const x = i % 2 === 0 ? -42 : 42;
    const dir = v.flip ? -1 : 1;
    tri(ctx, x, -54 + Math.floor(i / 2) * 6, x + dir * 14, -50 + Math.floor(i / 2) * 6, x, -46 + Math.floor(i / 2) * 6, i % 2 ? '#ffd166' : '#ef476f');
  }
  windowRow(ctx, -30, 2, 60, 22, v.lit, '#e9e4cf');
  // Gate with portcullis; stamp mutation lands a postmark on the wall.
  ctx.beginPath();
  ctx.moveTo(-11, 58); ctx.lineTo(-11, 34); ctx.quadraticCurveTo(0, 24, 11, 34); ctx.lineTo(11, 58);
  ctx.closePath();
  ctx.fillStyle = '#5b3a29'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
}

function heroElephant(ctx, v, t) {
  const sway = Math.sin(t / 40) * 1.2;
  ctx.translate(sway, 0);
  // Body.
  ellipse(ctx, -6, 2, 40, 30, v.color);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(-6, 2, 40, 30, 0, 0, Math.PI * 2); ctx.stroke();
  // Ear: silhouette swap trades round ear for a big fan.
  if (v.altShape) {
    ctx.beginPath();
    ctx.moveTo(16, -18); ctx.quadraticCurveTo(38, -26, 38, -2); ctx.quadraticCurveTo(36, 18, 20, 14); ctx.closePath();
    ctx.fillStyle = shade(v.color, 0.16); ctx.fill(); ctx.stroke();
  } else {
    ellipse(ctx, 18, -6, 13, 16, shade(v.color, 0.16));
    ctx.beginPath(); ctx.ellipse(18, -6, 13, 16, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // Head + trunk (flip mirrors the trunk curl).
  circle(ctx, 30, -8, 17, v.color);
  ctx.beginPath(); ctx.arc(30, -8, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = v.color; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(42, 0);
  ctx.quadraticCurveTo(54, 10, v.flip ? 46 : 52, 26);
  ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(42, 0); ctx.quadraticCurveTo(54, 10, v.flip ? 46 : 52, 26); ctx.stroke();
  // Legs + parade blanket (pattern mutation restyles it).
  rect(ctx, -32, 24, 11, 30, shade(v.color, -0.08));
  rect(ctx, 8, 24, 11, 30, shade(v.color, -0.08));
  ctx.beginPath();
  ctx.moveTo(-28, -20); ctx.lineTo(6, -24); ctx.lineTo(10, 2); ctx.lineTo(-24, 4);
  ctx.closePath();
  ctx.fillStyle = '#ef476f'; ctx.fill();
  ctx.save(); ctx.clip();
  if (v.pattern === 0) { ctx.fillStyle = '#ffd166'; for (let x = -28; x < 12; x += 9) ctx.fillRect(x, -26, 4, 32); }
  if (v.pattern === 1) { ctx.fillStyle = '#ffd166'; for (let y = -22; y < 4; y += 9) for (let x = -24; x < 10; x += 9) { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); } }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  drawFace(ctx, 32, -10, 10, v.face);
  drawAccessory(ctx, 30, -22, 11, v.accessory, '#ffd166');
  // Tail.
  ctx.strokeStyle = shade(v.color, -0.15); ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(-45, -6); ctx.quadraticCurveTo(-52, 6, -48, 18); ctx.stroke();
}

function heroRocket(ctx, v, t) {
  const bob = Math.sin(t / 26) * 1.2;
  ctx.translate(0, bob);
  if (v.beam) {
    // Exhaust plume.
    const grad = ctx.createLinearGradient(0, 34, 0, 66);
    grad.addColorStop(0, 'rgba(255,214,102,0.95)');
    grad.addColorStop(1, 'rgba(239,71,111,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-9, 34); ctx.lineTo(0, 66); ctx.lineTo(9, 34);
    ctx.closePath(); ctx.fill();
    circle(ctx, 0, 40, 6, '#ffe66d');
  }
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.quadraticCurveTo(16, -34, 15, 6);
  ctx.lineTo(15, 34);
  ctx.lineTo(-15, 34);
  ctx.lineTo(-15, 6);
  ctx.quadraticCurveTo(-16, -34, 0, -58);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = v.color;
  ctx.fillRect(-16, -58, 32, 16);
  ctx.fillRect(-16, 24, 32, 12);
  if (v.pattern === 1) { ctx.fillStyle = 'rgba(38,48,74,0.3)'; for (let y = -38; y < 22; y += 12) for (let x = -12; x < 14; x += 12) { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill(); } }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  circle(ctx, 0, -16, 8.4, '#4cc9f0');
  ctx.beginPath(); ctx.arc(0, -16, 8.4, 0, Math.PI * 2); ctx.stroke();
  circle(ctx, -2.6, -19, 2.6, '#ffffff');
  // Fins: silhouette swap trades swept fins for stub fins.
  if (v.altShape) {
    rect(ctx, -24, 22, 9, 14, v.color); rect(ctx, 15, 22, 9, 14, v.color);
  } else {
    tri(ctx, -15, 12, -28, 38, -15, 38, v.color);
    tri(ctx, 15, 12, 28, 38, 15, 38, v.color);
  }
  drawSignBoard(ctx, 0, 52, v.sign, 10, '#26304a');
}

function heroTurtle(ctx, v, t) {
  const bob = Math.sin(t / 44) * 1.2;
  ctx.translate(0, bob);
  // Shell dome with pattern mutation restyling the plates.
  ctx.beginPath();
  ctx.ellipse(0, 8, 46, 32, 0, Math.PI, 0);
  ctx.lineTo(46, 14); ctx.lineTo(-46, 14);
  ctx.closePath();
  ctx.fillStyle = v.color;
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.strokeStyle = 'rgba(38,48,74,0.55)'; ctx.lineWidth = 2.4;
  if (v.pattern === 0) {
    for (let i = -2; i <= 2; i += 1) { ctx.beginPath(); ctx.moveTo(i * 16, -26); ctx.lineTo(i * 16, 16); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-46, -8); ctx.lineTo(46, -8); ctx.stroke();
  } else if (v.pattern === 1) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let y = -20; y < 14; y += 13) for (let x = -38; x < 40; x += 13) { ctx.beginPath(); ctx.arc(x + ((y / 13) % 2) * 6, y, 3.2, 0, Math.PI * 2); ctx.fill(); }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let y = -24; y < 16; y += 12) for (let x = -46; x < 46; x += 12) { if (((x + 46) / 12 + (y + 24) / 12) % 2 < 1) ctx.fillRect(x, y, 12, 12); }
  }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  // Palm tree on the shell (count mutation changes fronds).
  ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -20); ctx.quadraticCurveTo(-2, -34, 2, -40); ctx.stroke();
  ctx.strokeStyle = '#2a9d8f'; ctx.lineWidth = 3.4;
  const fronds = Math.max(3, Math.min(7, v.count));
  for (let i = 0; i < fronds; i += 1) {
    const a = -2.6 + i * (2.4 / Math.max(1, fronds - 1));
    ctx.beginPath();
    ctx.moveTo(2, -40);
    ctx.quadraticCurveTo(2 + Math.cos(a) * 16, -40 + Math.sin(a) * 12, 2 + Math.cos(a) * 24, -34 + Math.sin(a) * 16);
    ctx.stroke();
  }
  // Head + flippers.
  circle(ctx, 52, 8, 11, shade(v.color, 0.2));
  ctx.beginPath(); ctx.arc(52, 8, 11, 0, Math.PI * 2); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
  drawFace(ctx, 53, 7, 7.4, v.face);
  ellipse(ctx, -34, 22, 13, 6, shade(v.color, 0.1));
  ellipse(ctx, 30, 24, 13, 6, shade(v.color, 0.1));
  if (v.altShape) { tri(ctx, -46, 10, -58, 2, -46, 18, shade(v.color, 0.1)); }
}

function heroClocktower(ctx, v, t) {
  rect(ctx, -17, -34, 34, 92, '#f4f1de');
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.strokeRect(-17, -34, 34, 92);
  tri(ctx, -22, -34, 22, -34, 0, -56, v.color);
  ctx.beginPath(); ctx.moveTo(-22, -34); ctx.lineTo(22, -34); ctx.lineTo(0, -56); ctx.closePath(); ctx.stroke();
  // Clock face: direction mutation moves the hands.
  circle(ctx, 0, -14, 14.5, '#ffffff');
  ctx.beginPath(); ctx.arc(0, -14, 14.5, 0, Math.PI * 2); ctx.stroke();
  const hourA = (v.direction * 3 + 10) / 12 * Math.PI * 2 - Math.PI / 2;
  const minA = (v.direction * 17 + 8) / 60 * Math.PI * 2 - Math.PI / 2;
  line(ctx, 0, -14, Math.cos(hourA) * 8, -14 + Math.sin(hourA) * 8, INK, 3);
  line(ctx, 0, -14, Math.cos(minA) * 11.4, -14 + Math.sin(minA) * 11.4, v.color, 2.4);
  circle(ctx, 0, -14, 2, INK);
  for (let i = 0; i < 12; i += 1) {
    const a = i / 12 * Math.PI * 2;
    circle(ctx, Math.cos(a) * 12, -14 + Math.sin(a) * 12, 1.1, INK);
  }
  windowRow(ctx, -12, 6, 24, 26, v.lit, '#f4f1de');
  rect(ctx, -7, 38, 14, 20, '#5b3a29');
  // Side houses.
  rect(ctx, -52, 26, 24, 32, shade(v.color, 0.25));
  tri(ctx, -55, 26, -25, 26, -40, 12, v.color);
  rect(ctx, 28, 26, 24, 32, shade(v.color, 0.25));
  tri(ctx, 25, 26, 55, 26, 40, 12, v.color);
  rect(ctx, -46, 34, 7, 7, v.lit > 4 ? '#ffe66d' : '#8a94a6');
  rect(ctx, 36, 34, 7, 7, v.lit > 6 ? '#ffe66d' : '#8a94a6');
  drawSignBoard(ctx, 0, 52, v.sign, 10, '#26304a');
}

function heroOctopus(ctx, v, t) {
  const bob = Math.sin(t / 34) * 1.4;
  ctx.translate(0, bob);
  // Arms: count mutation changes how many curl below.
  const arms = Math.max(4, Math.min(9, v.count + 2));
  ctx.strokeStyle = v.color; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < arms; i += 1) {
    const x = -34 + i * (68 / Math.max(1, arms - 1));
    const curl = (i % 2 === 0 ? 1 : -1) * (v.flip ? -1 : 1);
    ctx.beginPath();
    ctx.moveTo(x, 18);
    ctx.quadraticCurveTo(x + curl * 8, 34, x + curl * 14, 30 + Math.sin(t / 20 + i) * 2);
    ctx.stroke();
  }
  // Head dome.
  ctx.beginPath();
  ctx.ellipse(0, -6, 34, 30, 0, Math.PI, 0);
  ctx.lineTo(34, 20); ctx.lineTo(-34, 20);
  ctx.closePath();
  ctx.fillStyle = v.color;
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (let y = -30; y < 18; y += 12) for (let x = -28; x < 30; x += 12) { ctx.beginPath(); ctx.arc(x + ((y / 12) % 2) * 5, y, 2.8, 0, Math.PI * 2); ctx.fill(); }
  if (v.pattern === 2) { ctx.fillStyle = 'rgba(38,48,74,0.25)'; for (let y = -32; y < 20; y += 10) ctx.fillRect(-36, y, 72, 4); }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  drawFace(ctx, 0, -8, 15, v.face);
  drawAccessory(ctx, 0, -24, 13, v.accessory, '#ffd166');
  if (v.altShape) { circle(ctx, 0, -38, 7, v.color); ctx.beginPath(); ctx.arc(0, -38, 7, 0, Math.PI * 2); ctx.stroke(); }
}

function heroPyramid(ctx, v, t) {
  tri(ctx, -56, 44, 56, 44, 0, -40, '#e9c46a');
  tri(ctx, -56, 44, 0, -40, 0, 44, '#f4d58d');
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-56, 44); ctx.lineTo(0, -40); ctx.lineTo(56, 44); ctx.closePath(); ctx.stroke();
  // Brick lines.
  ctx.strokeStyle = 'rgba(120,84,30,0.5)'; ctx.lineWidth = 1.6;
  for (let i = 1; i < 5; i += 1) {
    const y = -40 + i * 17;
    const w = i * 11;
    ctx.beginPath(); ctx.moveTo(-w, y); ctx.lineTo(w, y); ctx.stroke();
  }
  tri(ctx, -7, -40, 7, -40, 0, -52, '#ffd166');
  // Giant shadow: shadow mutation stretches it across the dunes.
  ctx.save();
  ctx.globalAlpha = v.shadowLong ? 0.45 : 0.2;
  ctx.fillStyle = '#7a4a12';
  ctx.beginPath();
  ctx.moveTo(0, 44);
  ctx.lineTo(v.shadowLong ? 96 : 58, 58);
  ctx.lineTo(v.shadowLong ? 30 : 16, 58);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // Camel silhouette.
  ctx.fillStyle = '#8a5a3b';
  ellipse(ctx, -30, 34, 13, 8, '#8a5a3b');
  circle(ctx, -38, 24, 4.6, '#8a5a3b');
  rect(ctx, -40, 27, 4, 8, '#8a5a3b');
  rect(ctx, -36, 40, 3, 10, '#8a5a3b');
  rect(ctx, -24, 40, 3, 10, '#8a5a3b');
  ellipse(ctx, -30, 27, 6, 4, '#a9714b');
  // Palm oasis.
  ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(38, 52); ctx.quadraticCurveTo(42, 36, 46, 28); ctx.stroke();
  ctx.strokeStyle = '#2a9d8f'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i += 1) {
    const a = -2.8 + i * 0.6;
    ctx.beginPath();
    ctx.moveTo(46, 28);
    ctx.quadraticCurveTo(46 + Math.cos(a) * 12, 28 + Math.sin(a) * 9, 46 + Math.cos(a) * 18, 34 + Math.sin(a) * 12);
    ctx.stroke();
  }
  if (v.altShape) { tri(ctx, 0, -40, 20, 4, 34, 44, '#d9a441'); }
}

function heroTram(ctx, v, t) {
  const bob = Math.sin(t / 12) * 0.4;
  ctx.translate(0, bob);
  if (v.beam) drawBeam(ctx, 46, 6, 0.05, 70, 0.18);
  // Pantograph.
  line(ctx, -8, -30, 4, -44, INK, 2.4);
  line(ctx, 16, -30, 4, -44, INK, 2.4);
  line(ctx, -4, -46, 14, -46, INK, 3);
  // Body.
  ctx.fillStyle = v.color;
  roundRect(ctx, -52, -30, 104, 52, 10);
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(-52, -30, 104, 13);
  if (v.pattern === 0) { ctx.fillStyle = 'rgba(38,48,74,0.3)'; for (let x = -52; x < 54; x += 13) ctx.fillRect(x, -30, 5, 52); }
  if (v.pattern === 1) { ctx.fillStyle = 'rgba(38,48,74,0.3)'; for (let y = -24; y < 20; y += 12) for (let x = -44; x < 50; x += 12) { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill(); } }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
  roundRect(ctx, -52, -30, 104, 52, 10); ctx.stroke();
  // Windows row; lit mutation lights them.
  for (let i = 0; i < 5; i += 1) {
    rect(ctx, -44 + i * 19, -14, 14, 16, i * 2 < v.lit ? '#ffe66d' : '#bde0fe');
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.strokeRect(-44 + i * 19, -14, 14, 16);
  }
  circle(ctx, 50, 8, 4.6, v.beam ? '#ffe66d' : '#8a94a6');
  circle(ctx, -34, 28, 7, INK); circle(ctx, 34, 28, 7, INK);
  circle(ctx, -34, 28, 2.6, '#ffffff'); circle(ctx, 34, 28, 2.6, '#ffffff');
  drawSignBoard(ctx, -22, -38, v.sign, 10, '#26304a');
  // Wet reflection: reflection mutation flips the shimmer.
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = v.reflect ? v.color : '#4cc9f0';
  for (let i = 0; i < 6; i += 1) {
    const x = -46 + i * 17 + (v.reflect ? 5 : 0);
    ctx.fillRect(x, 40 + (i % 2) * 4, 11, 3.4);
  }
  ctx.restore();
  rect(ctx, -60, 36, 120, 3, '#20242e');
}

function heroMushroom(ctx, v, t) {
  // Stem house.
  ctx.beginPath();
  ctx.moveTo(-16, 58);
  ctx.quadraticCurveTo(-20, 10, -13, -8);
  ctx.lineTo(13, -8);
  ctx.quadraticCurveTo(20, 10, 16, 58);
  ctx.closePath();
  ctx.fillStyle = '#f4f1de';
  ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  // Cap: silhouette swap trades dome for a wide flat cap.
  ctx.beginPath();
  if (v.altShape) {
    ctx.ellipse(0, -12, 56, 15, 0, Math.PI, 0);
    ctx.lineTo(56, -6); ctx.lineTo(-56, -6);
  } else {
    ctx.ellipse(0, -10, 48, 30, 0, Math.PI, 0);
    ctx.lineTo(48, -4); ctx.lineTo(-48, -4);
  }
  ctx.closePath();
  ctx.fillStyle = v.color;
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const spots = [[-26, -22, 7], [-6, -30, 9], [16, -24, 6], [30, -14, 5], [-36, -12, 4.6]];
  for (const [x, y, r] of spots) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  if (v.pattern === 2) { ctx.fillStyle = 'rgba(38,48,74,0.3)'; for (let x = -48; x < 50; x += 12) ctx.fillRect(x, -42, 5, 40); }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  // Glow: glow mutation lights the cap and fireflies.
  if (v.glow) {
    drawGlow(ctx, 0, -14, 52, true, v.color);
    for (let i = 0; i < 6; i += 1) circle(ctx, -40 + i * 16, 22 + (i % 3) * 9, 2.4, '#ffe66d');
  }
  // Door + windows.
  ctx.beginPath();
  ctx.moveTo(-7, 58); ctx.lineTo(-7, 38); ctx.quadraticCurveTo(0, 30, 7, 38); ctx.lineTo(7, 58);
  ctx.closePath();
  ctx.fillStyle = '#8a5a3b'; ctx.fill(); ctx.stroke();
  circle(ctx, -10, 22, 5.4, v.lit > 3 ? '#ffe66d' : '#8a94a6');
  circle(ctx, 10, 22, 5.4, v.lit > 6 ? '#ffe66d' : '#8a94a6');
  // Small mushrooms; count mutation changes their number.
  const minis = Math.max(2, Math.min(6, v.count - 1));
  for (let i = 0; i < minis; i += 1) {
    const x = -46 + i * (92 / Math.max(1, minis - 1));
    rect(ctx, x - 2.4, 52, 4.8, 8, '#f4f1de');
    ctx.beginPath(); ctx.ellipse(x, 52, 8, 5.4, 0, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = i % 2 ? '#ffd166' : v.color; ctx.fill();
  }
}

function heroKite(ctx, v, t) {
  const sway = Math.sin(t / 38) * 2.4;
  ctx.translate(sway, Math.sin(t / 52) * 1.6);
  ctx.save();
  if (v.flip) ctx.scale(-1, 1);
  // Diamond kite.
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.lineTo(34, -12);
  ctx.lineTo(0, 30);
  ctx.lineTo(-34, -12);
  ctx.closePath();
  ctx.fillStyle = v.color;
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.moveTo(0, -56); ctx.lineTo(34, -12); ctx.lineTo(0, -12); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(-34, -12); ctx.lineTo(0, -12); ctx.closePath(); ctx.fill();
  if (v.pattern === 1) { ctx.fillStyle = 'rgba(38,48,74,0.35)'; for (let y = -48; y < 28; y += 12) for (let x = -28; x < 30; x += 12) { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill(); } }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  line(ctx, 0, -56, 0, 30, 'rgba(38,48,74,0.6)', 2);
  line(ctx, -34, -12, 34, -12, 'rgba(38,48,74,0.6)', 2);
  drawFace(ctx, 0, -14, 11, v.face);
  // Tail with bows; count mutation changes bow count.
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 30);
  ctx.quadraticCurveTo(14, 44, 4, 58);
  ctx.stroke();
  const bows = Math.max(2, Math.min(6, v.count - 1));
  for (let i = 0; i < bows; i += 1) {
    const x = 4 + Math.sin(i * 1.4) * 7;
    const y = 36 + i * (22 / bows);
    tri(ctx, x, y, x - 7, y - 3.4, x - 6, y + 3.4, i % 2 ? '#ffd166' : '#ef476f');
    tri(ctx, x, y, x + 7, y - 3.4, x + 6, y + 3.4, i % 2 ? '#ffd166' : '#ef476f');
  }
  ctx.restore();
  if (v.altShape) { tri(ctx, 0, -56, 12, -70, -4, -62, '#ffd166'); }
}

function heroSundial(ctx, v, t) {
  // Stone dial on a pedestal.
  rect(ctx, -14, 18, 28, 40, '#cfc7ae');
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(-14, 18, 28, 40);
  ellipse(ctx, 0, 14, 44, 15, '#e9e4cf');
  ctx.beginPath(); ctx.ellipse(0, 14, 44, 15, 0, 0, Math.PI * 2); ctx.stroke();
  // Hour marks.
  for (let i = 0; i < 12; i += 1) {
    const a = i / 12 * Math.PI * 2;
    line(ctx, Math.cos(a) * 34, 14 + Math.sin(a) * 10.6, Math.cos(a) * 40, 14 + Math.sin(a) * 12.6, INK, 2);
  }
  // Gnomon + shadow: direction mutation swings the shadow.
  tri(ctx, -4, 14, 12, 14, -4, -12, v.color);
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-4, 14); ctx.lineTo(12, 14); ctx.lineTo(-4, -12); ctx.closePath(); ctx.stroke();
  const shadowA = -0.5 + v.direction * 0.62;
  ctx.save();
  ctx.globalAlpha = v.shadowLong ? 0.5 : 0.32;
  ctx.fillStyle = '#5b4a2a';
  ctx.beginPath();
  ctx.moveTo(-4, 14);
  ctx.lineTo(-4 + Math.cos(shadowA) * (v.shadowLong ? 52 : 34), 14 + Math.sin(shadowA) * 11);
  ctx.lineTo(2 + Math.cos(shadowA) * (v.shadowLong ? 52 : 34), 16 + Math.sin(shadowA) * 11);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // Sun with rays above; glow mutation brightens it.
  drawGlow(ctx, -34, -40, v.glow ? 30 : 16, v.glow, '#ffd166');
  circle(ctx, -34, -40, 11, '#ffd166');
  ctx.strokeStyle = '#fb8500'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 8; i += 1) {
    const a = i / 8 * Math.PI * 2 + t / 200;
    ctx.beginPath();
    ctx.moveTo(-34 + Math.cos(a) * 14, -40 + Math.sin(a) * 14);
    ctx.lineTo(-34 + Math.cos(a) * 20, -40 + Math.sin(a) * 20);
    ctx.stroke();
  }
  drawSignBoard(ctx, 26, -34, v.sign, 10, '#26304a');
  if (v.altShape) { circle(ctx, 34, -6, 7, v.color); }
}

const HERO_PAINTERS = {
  lighthouse: heroLighthouse, whale: heroWhale, train: heroTrain, balloon: heroBalloon,
  windmill: heroWindmill, ship: heroShip, volcano: heroVolcano, bridge: heroBridge,
  ferris: heroFerris, castle: heroCastle, elephant: heroElephant, rocket: heroRocket,
  turtle: heroTurtle, clocktower: heroClocktower, octopus: heroOctopus, pyramid: heroPyramid,
  tram: heroTram, mushroom: heroMushroom, kite: heroKite, sundial: heroSundial,
};

/** Paint the giant hero subject for a theme. */
export function drawHero(ctx, theme, view, tick) {
  const painter = HERO_PAINTERS[theme.hero] || heroLighthouse;
  ctx.save();
  ctx.translate(view.x, view.y);
  const s = 2.6 * view.scale;
  ctx.scale(s, s);
  painter(ctx, view, tick);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Large props around the hero. Local box roughly x -26..26, y -26..26 */
/* painted at scale ~1.25 so every prop reads at thumbnail size.       */
/* ------------------------------------------------------------------ */

function propSun(ctx, v, t) {
  drawGlow(ctx, 0, 0, v.glow ? 34 : 20, v.glow, '#ffd166');
  ctx.strokeStyle = '#fb8500'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (let i = 0; i < 8; i += 1) {
    const a = i / 8 * Math.PI * 2 + t / 240;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 15, Math.sin(a) * 15);
    ctx.lineTo(Math.cos(a) * 22, Math.sin(a) * 22);
    ctx.stroke();
  }
  circle(ctx, 0, 0, 13, v.color === '#ffffff' ? '#ffd166' : v.color);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke();
  drawFace(ctx, 0, 0, 9, v.face);
  if (v.beam) drawBeam(ctx, 0, 0, 0.7, 60, 0.22);
}

function propCloud(ctx, v, t) {
  const drift = Math.sin(t / 70 + v.x) * 2;
  ctx.translate(drift, 0);
  ctx.fillStyle = v.color === '#ffffff' ? '#ffffff' : shade(v.color, 0.3);
  ellipse(ctx, -12, 4, 15, 10, ctx.fillStyle);
  ellipse(ctx, 4, -4, 17, 12, ctx.fillStyle);
  ellipse(ctx, 16, 5, 13, 9, ctx.fillStyle);
  ctx.strokeStyle = 'rgba(38,48,74,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(2, 2, 27, 13, 0, 0, Math.PI * 2); ctx.stroke();
  drawFace(ctx, 2, 0, 8, v.face);
  if (v.altShape) { circle(ctx, -20, -8, 8, '#ffffff'); }
}

function propBanner(ctx, v, t) {
  // String of pennants across the top; count mutation changes their number.
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-52, -8);
  ctx.quadraticCurveTo(0, 6, 52, -8);
  ctx.stroke();
  const flags = Math.max(3, Math.min(8, v.count + 1));
  const cols = ['#ef476f', '#ffd166', '#06d6a0', '#4cc9f0', '#f78c6b'];
  for (let i = 0; i < flags; i += 1) {
    const x = -46 + i * (92 / Math.max(1, flags - 1));
    const y = -6 + Math.sin((i / Math.max(1, flags - 1)) * Math.PI) * 7;
    const dir = v.flip ? -1 : 1;
    tri(ctx, x, y, x + dir * 11, y + 3, x, y + 13, cols[i % cols.length]);
  }
  drawSignBoard(ctx, 0, -16, v.sign, 10, v.color);
}

function propBird(ctx, v, t) {
  const flap = Math.sin(t / 14 + v.x) * 0.5;
  ctx.save();
  if (v.flip) ctx.scale(-1, 1);
  ellipse(ctx, 0, 0, 15, 10, v.color);
  circle(ctx, 13, -6, 7.4, v.color);
  tri(ctx, 19, -6, 27, -4, 19, -2, '#fb8500');
  ctx.save();
  ctx.translate(-2, -2);
  ctx.rotate(-0.5 + flap * (v.altShape ? 1.6 : 1));
  ellipse(ctx, -8, -4, 12, 5, shade(v.color, -0.18));
  ctx.restore();
  tri(ctx, -14, 0, -24, -5, -22, 4, shade(v.color, -0.18));
  circle(ctx, 15, -8, 1.8, INK);
  ctx.restore();
  drawFace(ctx, 4, 2, 6, v.face);
}

function propFlag(ctx, v, t) {
  rect(ctx, -2, -24, 4, 48, '#5b3a29');
  const dir = v.flip ? -1 : 1;
  const wave = Math.sin(t / 18) * 2;
  ctx.beginPath();
  ctx.moveTo(2 * dir, -24);
  ctx.quadraticCurveTo(dir * 16, -22 + wave, dir * 28, -18 + wave);
  ctx.quadraticCurveTo(dir * 16, -12 + wave, dir * 2, -10);
  ctx.closePath();
  ctx.fillStyle = v.color;
  ctx.fill();
  ctx.save(); ctx.clip();
  if (v.pattern === 0) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; for (let y = -24; y < -8; y += 6) ctx.fillRect(dir > 0 ? 0 : -30, y, 30, 2.6); }
  if (v.pattern === 1) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; for (let x = 4; x < 28; x += 8) { ctx.beginPath(); ctx.arc(dir * x, -17, 2, 0, Math.PI * 2); ctx.fill(); } }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  // Direction arrow pennant below.
  const a = v.direction * Math.PI / 2;
  tri(ctx, Math.cos(a) * 12, 6 + Math.sin(a) * 6, Math.cos(a) * 20, 6 + Math.sin(a) * 10, Math.cos(a) * 10, 10 + Math.sin(a) * 8, '#ffd166');
  circle(ctx, 0, -26, 3.4, '#ffd166');
}

function propSign(ctx, v) {
  rect(ctx, -3, -6, 6, 30, '#5b3a29');
  drawSignBoard(ctx, 0, -16, v.sign, 13, v.color);
  if (v.glow) drawGlow(ctx, 0, -16, 26, true, v.color);
}

function propHouse(ctx, v, t) {
  rect(ctx, -20, -4, 40, 28, '#f4f1de');
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(-20, -4, 40, 28);
  if (v.altShape) {
    rect(ctx, -23, -14, 46, 10, v.color);
    ctx.strokeRect(-23, -14, 46, 10);
  } else {
    tri(ctx, -24, -4, 24, -4, 0, -24, v.color);
    ctx.beginPath(); ctx.moveTo(-24, -4); ctx.lineTo(24, -4); ctx.lineTo(0, -24); ctx.closePath(); ctx.stroke();
  }
  windowRow(ctx, -15, 0, 30, 14, v.lit, '#f4f1de');
  rect(ctx, -4.6, 12, 9.2, 12, '#8a5a3b');
  drawSignBoard(ctx, 0, -30, v.sign, 8.4, '#26304a');
}

function propTree(ctx, v, t) {
  rect(ctx, -3.4, 4, 6.8, 22, '#8a5a3b');
  if (v.altShape) {
    tri(ctx, -20, 6, 20, 6, 0, -16, '#2a9d8f');
    tri(ctx, -15, -8, 15, -8, 0, -28, '#2a9d8f');
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-20, 6); ctx.lineTo(0, -16); ctx.lineTo(20, 6); ctx.closePath(); ctx.stroke();
  } else {
    circle(ctx, 0, -12, 17, '#57cc99');
    circle(ctx, -13, -4, 11, '#57cc99');
    circle(ctx, 13, -4, 11, '#57cc99');
    ctx.strokeStyle = 'rgba(38,48,74,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -8, 19, 0, Math.PI * 2); ctx.stroke();
  }
  // Fruit: count mutation changes their number.
  const fruit = Math.max(2, Math.min(8, v.count));
  for (let i = 0; i < fruit; i += 1) {
    const a = i * 2.4;
    circle(ctx, Math.cos(a) * 11, -10 + Math.sin(a) * 9, 3.2, v.color);
  }
  drawAccessory(ctx, 0, -22, 8, v.accessory, '#ef476f');
}

function propLamp(ctx, v, t) {
  rect(ctx, -2.6, -8, 5.2, 34, INK);
  rect(ctx, -8, 24, 16, 4, INK);
  drawGlow(ctx, 0, -16, v.glow ? 26 : 13, v.glow, '#ffd166');
  circle(ctx, 0, -16, 8, v.glow ? '#fff3b0' : '#cfd8dc');
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(0, -16, 8, 0, Math.PI * 2); ctx.stroke();
  tri(ctx, -10, -22, 10, -22, 0, -30, v.color);
  if (v.beam) drawBeam(ctx, 0, -16, Math.PI / 2.4, 52, 0.3);
  drawAccessory(ctx, 0, -26, 7, v.accessory, '#ef476f');
}

function propPerson(ctx, v, t) {
  const bob = Math.sin(t / 22 + v.x) * 1.2;
  ctx.translate(0, bob);
  // Body with pattern mutation restyling the coat.
  ctx.beginPath();
  ctx.moveTo(-9, 24); ctx.lineTo(-7, -2); ctx.lineTo(7, -2); ctx.lineTo(9, 24);
  ctx.closePath();
  ctx.fillStyle = v.color;
  ctx.fill();
  ctx.save(); ctx.clip();
  if (v.pattern === 0) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; for (let y = -2; y < 24; y += 7) ctx.fillRect(-10, y, 20, 3); }
  if (v.pattern === 1) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; for (let y = 2; y < 24; y += 8) for (let x = -6; x < 8; x += 7) { ctx.beginPath(); ctx.arc(x, y, 1.9, 0, Math.PI * 2); ctx.fill(); } }
  if (v.pattern === 2) { ctx.fillStyle = 'rgba(38,48,74,0.3)'; for (let y = -2; y < 24; y += 8) for (let x = -10; x < 10; x += 8) { if (((x + 10) / 8 + (y + 2) / 8) % 2 < 1) ctx.fillRect(x, y, 8, 8); } }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
  // Scarf: flip mirrors which side it hangs.
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-7, -6, 14, 4.4);
  ctx.fillRect(v.flip ? -11 : 7, -4, 4.4, 12);
  circle(ctx, 0, -13, 8.6, '#ffd9b3');
  ctx.beginPath(); ctx.arc(0, -13, 8.6, 0, Math.PI * 2); ctx.stroke();
  drawFace(ctx, 0, -12.4, 6.4, v.face);
  drawAccessory(ctx, 0, -19, 7.4, v.accessory, '#4361ee');
  rect(ctx, -8, 24, 6, 5, INK);
  rect(ctx, 2, 24, 6, 5, INK);
}

function propAnimal(ctx, v, t) {
  const bob = Math.sin(t / 18 + v.x) * 1.4;
  ctx.translate(0, bob);
  ctx.save();
  if (v.flip) ctx.scale(-1, 1);
  ellipse(ctx, -2, 4, 16, 11, v.color);
  circle(ctx, 13, -4, 8.4, v.color);
  // Ears: silhouette swap trades pointy for floppy.
  if (v.altShape) {
    ellipse(ctx, 8, -2, 4, 9, shade(v.color, -0.2));
    ellipse(ctx, 18, -2, 4, 9, shade(v.color, -0.2));
  } else {
    tri(ctx, 7, -10, 10, -19, 13, -10, shade(v.color, -0.15));
    tri(ctx, 14, -11, 18, -19, 20, -10, shade(v.color, -0.15));
  }
  // Tail.
  ctx.strokeStyle = shade(v.color, -0.15); ctx.lineWidth = 3.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-17, 0); ctx.quadraticCurveTo(-24, -8, -20, -14); ctx.stroke();
  rect(ctx, -12, 12, 5, 10, shade(v.color, -0.1));
  rect(ctx, 6, 12, 5, 10, shade(v.color, -0.1));
  ctx.restore();
  ctx.strokeStyle = 'rgba(38,48,74,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(-2, 4, 16, 11, 0, 0, Math.PI * 2); ctx.stroke();
  drawFace(ctx, 13, -4, 6.4, v.face);
  drawAccessory(ctx, 13, -11, 6.8, v.accessory, '#ef476f');
  if (v.reflect) {
    ctx.save(); ctx.globalAlpha = 0.3;
    ellipse(ctx, -2, 30, 15, 4, v.color);
    ctx.restore();
  }
}

function propCrate(ctx, v) {
  rect(ctx, -17, -12, 34, 30, '#c48a5e');
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(-17, -12, 34, 30);
  line(ctx, -17, -12, 17, 18, 'rgba(38,48,74,0.45)', 2);
  line(ctx, 17, -12, -17, 18, 'rgba(38,48,74,0.45)', 2);
  // Goods on top: count mutation changes their number.
  const goods = Math.max(2, Math.min(7, v.count));
  for (let i = 0; i < goods; i += 1) {
    circle(ctx, -13 + i * (26 / Math.max(1, goods - 1)), -16, 4.4, i % 2 ? '#ffd166' : v.color);
  }
  if (v.pattern === 1) { ctx.fillStyle = 'rgba(38,48,74,0.3)'; for (let x = -14; x < 16; x += 9) ctx.fillRect(x, -12, 4, 30); }
}

function propBoat(ctx, v, t) {
  const bob = Math.sin(t / 30 + v.x) * 1.4;
  ctx.translate(0, bob);
  ctx.save();
  if (v.flip) ctx.scale(-1, 1);
  line(ctx, 0, 8, 0, -22, '#5b3a29', 3);
  tri(ctx, 0, -22, 0, 2, 17, 2, '#ffffff');
  tri(ctx, 0, -18, 0, 0, -13, 0, v.color);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(-22, 8); ctx.lineTo(22, 8); ctx.lineTo(15, 20); ctx.lineTo(-15, 20);
  ctx.closePath();
  ctx.fillStyle = v.color;
  ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
  if (v.reflect) {
    ctx.save(); ctx.globalAlpha = 0.35;
    ctx.fillStyle = v.color;
    ctx.beginPath();
    ctx.moveTo(-20, 26); ctx.lineTo(20, 26); ctx.lineTo(14, 32); ctx.lineTo(-14, 32);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

const PROP_PAINTERS = {
  sun: propSun, cloud: propCloud, banner: propBanner, bird: propBird, flag: propFlag,
  sign: propSign, house: propHouse, tree: propTree, lamp: propLamp, person: propPerson,
  animal: propAnimal, crate: propCrate, boat: propBoat,
};

/** Resolve the view for one object on one panel. */
export function viewFor(object, diff, side) {
  return applyMutation(object, diff, side);
}

/** Paint one object (hero or prop) with its resolved view. */
export function drawObject(ctx, object, view, tick, theme) {
  if (view.hidden) return;
  const s = object.scale * view.scale;
  const groundY = view.y + (object.kind === 'hero' ? 150 : 26 * s);
  if (view.shadow) drawSoftShadow(ctx, view.x, groundY, object.kind === 'hero' ? 92 : 30 * s, view.shadowLong);
  if (object.kind === 'hero') {
    drawHero(ctx, theme, view, tick);
  } else {
    ctx.save();
    ctx.translate(view.x, view.y);
    ctx.scale(s, s);
    const painter = PROP_PAINTERS[object.kind] || propCrate;
    painter(ctx, view, tick);
    ctx.restore();
  }
  if (view.stamp && object.kind === 'hero') drawPostmark(ctx, view.x + 96, view.y - 108, view.stamp, 1);
  if (view.stamp && object.kind !== 'hero') drawPostmark(ctx, view.x + 20, view.y - 20, view.stamp, 0.55);
  drawWeather(ctx, view.weather);
}

/** Gold ring marking a found difference; fresh finds pulse. */
export function drawFoundRing(ctx, x, y, r, tick, fresh) {
  const pulse = fresh ? 1 + Math.sin(tick / 6) * 0.07 : 1;
  ctx.save();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.82 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.82 * pulse + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(x + r * 0.58 * pulse, y - r * 0.58 * pulse, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a4a12';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + r * 0.58 * pulse - 4.4, y - r * 0.58 * pulse);
  ctx.lineTo(x + r * 0.58 * pulse - 1, y - r * 0.58 * pulse + 3.6);
  ctx.lineTo(x + r * 0.58 * pulse + 5, y - r * 0.58 * pulse - 4);
  ctx.stroke();
  ctx.restore();
}

/** Paper grain + vignette, identical on both panels (fixed seed). */
export function drawPaperTexture(ctx) {
  const rng = makeRng(4242);
  ctx.save();
  ctx.fillStyle = 'rgba(120,90,40,0.10)';
  for (let i = 0; i < 260; i += 1) {
    ctx.fillRect(rng() * PANEL_W, rng() * PANEL_H, 1.6, 1.6);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < 160; i += 1) {
    ctx.fillRect(rng() * PANEL_W, rng() * PANEL_H, 1.4, 1.4);
  }
  const grad = ctx.createRadialGradient(PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.42, PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.78);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(40,26,10,0.20)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  ctx.restore();
}

/** Perforated stamp in the postcard corner, with the hero's initial. */
function drawStampCorner(ctx, theme) {
  ctx.save();
  ctx.translate(PANEL_W - 74, 16);
  ctx.fillStyle = '#fffdf5';
  ctx.fillRect(0, 0, 58, 70);
  ctx.fillStyle = 'rgba(38,48,74,0.25)';
  for (let x = 2; x < 58; x += 8) { ctx.beginPath(); ctx.arc(x, 0, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(x, 70, 2.2, 0, Math.PI * 2); ctx.fill(); }
  for (let y = 2; y < 70; y += 8) { ctx.beginPath(); ctx.arc(0, y, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(58, y, 2.2, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = theme.accents[0];
  ctx.fillRect(6, 6, 46, 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 26px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(theme.name.charAt(0), 29, 29);
  ctx.fillStyle = INK;
  ctx.font = `900 11px ${FONT}`;
  ctx.fillText('25¢', 29, 60);
  ctx.restore();
  // Postmark circles overlapping the stamp.
  ctx.save();
  ctx.strokeStyle = 'rgba(38,48,74,0.55)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(PANEL_W - 84, 44, 24, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(PANEL_W - 84, 44, 16, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

/** Sky, ridge and ground band for a postcard theme. */
function drawBackdrop(ctx, theme, tick) {
  ctx.fillStyle = verticalGradient(ctx, 0, PANEL_H, theme.sky[0], theme.sky[1]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  if (theme.mood === 'night' || theme.mood === 'underwater') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 26; i += 1) {
      const x = (i * 83 + 30) % PANEL_W;
      const y = (i * 47 + 18) % 210;
      ctx.globalAlpha = 0.4 + ((i * 7) % 5) * 0.12;
      ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3) * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Distant ridge.
  ctx.fillStyle = shade(theme.ground[0], 0.08);
  ctx.beginPath();
  ctx.moveTo(0, 330);
  ctx.quadraticCurveTo(120, 268, 250, 318);
  ctx.quadraticCurveTo(380, 362, 480, 306);
  ctx.quadraticCurveTo(530, 282, PANEL_W, 300);
  ctx.lineTo(PANEL_W, PANEL_H);
  ctx.lineTo(0, PANEL_H);
  ctx.closePath();
  ctx.fill();
  // Ground band with texture strokes.
  ctx.fillStyle = verticalGradient(ctx, 380, PANEL_H, theme.ground[0], theme.ground[1]);
  ctx.fillRect(0, 392, PANEL_W, PANEL_H - 392);
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i += 1) {
    const y = 408 + i * 14;
    ctx.beginPath();
    for (let x = 10; x < PANEL_W - 10; x += 34) {
      ctx.moveTo(x, y + Math.sin(x / 30 + i) * 2);
      ctx.lineTo(x + 18, y + Math.sin(x / 30 + i) * 2);
    }
    ctx.stroke();
  }
  if (theme.mood === 'rain') drawWeather(ctx, 1);
}

/**
 * Paint one full postcard panel. `marks` carries found diff ids, the fresh
 * find, hint overlays and the miss cross. The cream postcard border and
 * caption strip frame the art like a mailed card.
 */
export function drawPanel(ctx, scene, side, tick, marks) {
  const theme = scene.theme;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PANEL_W, PANEL_H);
  ctx.clip();
  drawBackdrop(ctx, theme, tick);
  const diffByObject = new Map();
  for (const diff of scene.diffs) diffByObject.set(diff.objectIndex, diff);
  for (let i = 0; i < scene.objects.length; i += 1) {
    const object = scene.objects[i];
    const diff = diffByObject.get(i);
    drawObject(ctx, object, viewFor(object, diff, side), tick, theme);
    if (diff && diff.kind === 'appear' && side === 'R') {
      drawObject(ctx, diff.extra, viewFor(diff.extra, null, side), tick, theme);
    }
  }
  // Postcard frame: cream border + caption.
  ctx.strokeStyle = '#fff8e7';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, PANEL_W - 14, PANEL_H - 14);
  ctx.strokeStyle = 'rgba(38,48,74,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(15, 15, PANEL_W - 30, PANEL_H - 30);
  ctx.fillStyle = 'rgba(255,248,231,0.92)';
  ctx.fillRect(16, PANEL_H - 44, 250, 27);
  ctx.fillStyle = INK;
  ctx.font = `900 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(theme.name.toUpperCase(), 26, PANEL_H - 30);
  drawStampCorner(ctx, theme);
  drawPaperTexture(ctx);
  // Hint + found overlays.
  if (marks) {
    if (marks.pulseQuadrant >= 0) {
      const qx = (marks.pulseQuadrant % 2) * (PANEL_W / 2);
      const qy = Math.floor(marks.pulseQuadrant / 2) * (PANEL_H / 2);
      ctx.save();
      ctx.globalAlpha = 0.16 + Math.sin(tick / 8) * 0.05;
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(qx, qy, PANEL_W / 2, PANEL_H / 2);
      ctx.restore();
    }
    for (const diff of scene.diffs) {
      if (marks.found && marks.found[diff.id]) {
        drawFoundRing(ctx, diff.x, diff.y, diff.r, tick, marks.freshId === diff.id);
      } else if (marks.revealId === diff.id) {
        ctx.save();
        ctx.strokeStyle = '#4cc9f0';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(diff.x, diff.y, diff.r * 0.82, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (marks.miss) {
      ctx.save();
      ctx.strokeStyle = '#ef476f';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      const r = 13;
      ctx.beginPath();
      ctx.moveTo(marks.miss.x - r, marks.miss.y - r);
      ctx.lineTo(marks.miss.x + r, marks.miss.y + r);
      ctx.moveTo(marks.miss.x + r, marks.miss.y - r);
      ctx.lineTo(marks.miss.x - r, marks.miss.y + r);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}

/** Render a panel to an offscreen canvas (for the sync lens bitmap). */
export function renderPanelCanvas(scene, side, tick, marks) {
  const canvas = document.createElement('canvas');
  canvas.width = PANEL_W;
  canvas.height = PANEL_H;
  const ctx = canvas.getContext('2d');
  drawPanel(ctx, scene, side, tick, marks);
  return canvas;
}

/**
 * Sync Lens: a 3x magnifier that crops a freshly rendered panel bitmap, so
 * the magnified art is pixel-aligned with the panel beneath it.
 */
export function drawSyncLens(ctx, scene, side, tick, rawX, rawY, marks) {
  const bitmap = renderPanelCanvas(scene, side, tick, marks);
  const lensR = 92;
  const zoom = 3;
  const srcW = (lensR * 2) / zoom;
  const srcH = (lensR * 2) / zoom;
  const sx = Math.max(0, Math.min(PANEL_W - srcW, rawX - srcW / 2));
  const sy = Math.max(0, Math.min(PANEL_H - srcH, rawY - srcH / 2));
  ctx.save();
  ctx.beginPath();
  ctx.arc(rawX, rawY, lensR, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(bitmap, sx, sy, srcW, srcH, rawX - lensR, rawY - lensR, lensR * 2, lensR * 2);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(rawX, rawY, lensR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(rawX, rawY, lensR + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, rawX - 26, rawY - lensR - 22, 52, 20, 9);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = `900 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('3×', rawX, rawY - lensR - 11);
  ctx.restore();
}

/** Particle burst pieces (positions precomputed by the game loop). */
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const x = p.x + p.vx * p.age;
    const y = p.y + p.vy * p.age + p.age * p.age * 0.045;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p.age / 40);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(x, y, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Frame + A/B label around a painted panel rect. */
export function drawPanelFrame(ctx, x, y, w, h, label) {
  ctx.save();
  ctx.strokeStyle = '#fff8e7';
  ctx.lineWidth = 5;
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 14);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(38,48,74,0.6)';
  ctx.lineWidth = 2;
  roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 16);
  ctx.stroke();
  if (label) {
    ctx.fillStyle = '#ffd166';
    roundRect(ctx, x + 10, y + 10, 44, 30, 9);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = `900 19px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 32, y + 26);
  }
  ctx.restore();
}
