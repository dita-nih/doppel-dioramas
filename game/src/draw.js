// The diorama painter: layered isometric scenes drawn procedurally on canvas.
// Both panels run the same code; the right panel applies each difference mutation.
import { PANEL_H, PANEL_W } from './scenes.js';

export const PANEL_SCALE_X = 600 / PANEL_W;
export const PANEL_SCALE_Y = 470 / PANEL_H;

/** Vertical gradient helper. */
export function verticalGradient(ctx, y0, y1, top, bottom) {
  const gradient = ctx.createLinearGradient(0, y0, 0, y1);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  return gradient;
}

/** Rounded rectangle path. */
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Soft ellipse shadow under an object; `long` stretches it for shadow differences. */
export function drawSoftShadow(ctx, x, y, w, long) {
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = '#10101c';
  ctx.beginPath();
  ctx.ellipse(x + (long ? 16 : 3), y, w * (long ? 0.85 : 0.55), w * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Sky, sun or moon, drifting clouds and a distant skyline silhouette. */
export function drawSkyAndSkyline(ctx, theme, tick) {
  ctx.fillStyle = verticalGradient(ctx, 0, 190, theme.sky[0], theme.sky[1]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  const night = theme.id === 'night-market' || theme.id === 'observatory' || theme.id === 'library';
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = night ? '#f8f4d8' : '#fff3b0';
  ctx.beginPath();
  ctx.arc(482, 52, night ? 17 : 24, 0, Math.PI * 2);
  ctx.fill();
  if (night) {
    ctx.fillStyle = theme.sky[0];
    ctx.beginPath();
    ctx.arc(490, 46, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 26; i += 1) {
      const sx = (i * 67 + 23) % PANEL_W;
      const sy = (i * 41 + 9) % 120;
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(tick * 0.02 + i));
      ctx.fillRect(sx, sy, 2.4, 2.4);
    }
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 173 + tick * 0.12) % (PANEL_W + 140)) - 70;
    const cy = 30 + i * 22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 22, cy + 3, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.32;
  ctx.fillStyle = '#141428';
  for (let i = 0; i < 9; i += 1) {
    const bw = 46 + ((i * 37) % 30);
    const bh = 54 + ((i * 53) % 66);
    ctx.fillRect(i * 64 - 6, 168 - bh, bw, bh);
    ctx.beginPath();
    ctx.moveTo(i * 64 - 8, 168 - bh);
    ctx.lineTo(i * 64 - 6 + bw / 2, 150 - bh);
    ctx.lineTo(i * 64 - 4 + bw, 168 - bh);
    ctx.fill();
  }
  ctx.restore();
}

/** Isometric ground: checker diamonds, a path and scattered tufts and flowers. */
export function drawIsoGround(ctx, theme, tick) {
  ctx.fillStyle = verticalGradient(ctx, 150, PANEL_H, theme.ground[1], theme.ground[0]);
  ctx.fillRect(0, 150, PANEL_W, PANEL_H - 150);
  const tw = 56;
  const th = 28;
  for (let row = 0; row < 11; row += 1) {
    for (let col = -1; col < 12; col += 1) {
      const cx = col * tw + (row % 2 ? tw / 2 : 0);
      const cy = 158 + row * th;
      ctx.fillStyle = (row + col) % 2 === 0 ? theme.ground[0] : theme.ground[1];
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + tw / 2, cy + th / 2);
      ctx.lineTo(cx, cy + th);
      ctx.lineTo(cx - tw / 2, cy + th / 2);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.lineTo(PANEL_W, 150);
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 42; i += 1) {
    const fx = (i * 97 + 31) % PANEL_W;
    const fy = 196 + ((i * 61) % 226);
    ctx.fillStyle = theme.accents[i % theme.accents.length];
    ctx.beginPath();
    ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2f7d3c';
    ctx.fillRect(fx - 0.7, fy + 1, 1.4, 4);
  }
  void tick;
}

/** Isometric box with lit top, front and side faces. */
export function drawIsoBox(ctx, x, y, w, h, color, dark, light) {
  const d = w * 0.32;
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y - h);
  ctx.lineTo(x + w / 2 + d, y - h - d * 0.5);
  ctx.lineTo(x + w / 2 + d, y - d * 0.5);
  ctx.lineTo(x + w / 2, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - h);
  ctx.lineTo(x - w / 2 + d, y - h - d * 0.5);
  ctx.lineTo(x + w / 2 + d, y - h - d * 0.5);
  ctx.lineTo(x + w / 2, y - h);
  ctx.closePath();
  ctx.fill();
}

/** Window grid; pattern variant swaps lit windows for dots or stripes. */
export function drawWindows(ctx, x, y, w, h, pattern, color) {
  const cols = 3;
  const rows = 3;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const wx = x - w / 2 + 7 + c * ((w - 14) / cols);
      const wy = y - h + 8 + r * ((h - 22) / rows);
      const lit = (r * cols + c + pattern) % 3 !== 0;
      ctx.fillStyle = lit ? color : '#2b2b3d';
      if (pattern === 2) {
        ctx.beginPath();
        ctx.arc(wx + 5, wy + 5, 4.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(wx, wy, 10, 11);
        if (pattern === 1) {
          ctx.fillStyle = '#2b2b3d';
          ctx.fillRect(wx, wy + 4.5, 10, 2);
        }
      }
    }
  }
}

/** A shop or house with roof, door, windows and a word sign. */
export function drawBuilding(ctx, object, view) {
  const s = object.scale * view.scale;
  const w = 62 * s;
  const h = 64 * s;
  drawIsoBox(ctx, view.x, view.y, w, h, view.color, shade(view.color, -38), shade(view.color, 26));
  ctx.fillStyle = shade(view.color, -55);
  ctx.beginPath();
  ctx.moveTo(view.x - w / 2 - 4, view.y - h);
  ctx.lineTo(view.x, view.y - h - 20 * s);
  ctx.lineTo(view.x + w / 2 + 4, view.y - h);
  ctx.closePath();
  ctx.fill();
  drawWindows(ctx, view.x, view.y, w, h, view.pattern, '#ffe9a3');
  ctx.fillStyle = '#3a2a20';
  ctx.fillRect(view.x - 6 * s, view.y - 20 * s, 12 * s, 20 * s);
  drawSignBoard(ctx, view.x, view.y - h - 26 * s, view.sign, 9 * s);
}

/** Market stall: striped canopy, counter and colourful goods. */
export function drawStall(ctx, object, view) {
  const s = object.scale * view.scale;
  drawIsoBox(ctx, view.x, view.y, 56 * s, 26 * s, '#8a5a3b', '#6f452a', '#a5714b');
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = ['#ef476f', '#ffd166', '#06d6a0', '#4cc9f0', '#f78c6b'][(i + object.variant) % 5];
    ctx.beginPath();
    ctx.arc(view.x - 20 * s + i * 10 * s, view.y - 30 * s, 4.6 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#5b3a24';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(view.x - 28 * s, view.y - 24 * s);
  ctx.lineTo(view.x - 28 * s, view.y - 52 * s);
  ctx.moveTo(view.x + 28 * s, view.y - 24 * s);
  ctx.lineTo(view.x + 28 * s, view.y - 52 * s);
  ctx.stroke();
  const canopyW = 68 * s;
  if (view.pattern === 2) {
    ctx.fillStyle = view.color;
    ctx.beginPath();
    ctx.moveTo(view.x - canopyW / 2, view.y - 50 * s);
    ctx.lineTo(view.x, view.y - 66 * s);
    ctx.lineTo(view.x + canopyW / 2, view.y - 50 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.arc(view.x - 24 * s + i * 10 * s, view.y - 54 * s, 2.2 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? view.color : '#ffffff';
      const x0 = view.x - canopyW / 2 + i * (canopyW / 6);
      ctx.beginPath();
      ctx.moveTo(x0, view.y - 50 * s);
      ctx.lineTo(x0 + canopyW / 12, view.y - 64 * s);
      ctx.lineTo(x0 + canopyW / 6, view.y - 50 * s);
      ctx.closePath();
      ctx.fill();
    }
  }
  drawSignBoard(ctx, view.x, view.y - 72 * s, view.sign, 9.5 * s);
}

/** Tree with layered foliage and fruit dots. */
export function drawTree(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  const sway = Math.sin(tick * 0.02 + object.phase) * 1.6;
  ctx.fillStyle = '#6f452a';
  ctx.fillRect(view.x - 3 * s, view.y - 26 * s, 6 * s, 26 * s);
  const blobs = [[0, -44, 20], [-15, -34, 14], [15, -34, 14], [0, -58, 14]];
  for (const [bx, by, br] of blobs) {
    ctx.fillStyle = shade(view.color, by === -58 ? 18 : 0);
    ctx.beginPath();
    ctx.arc(view.x + (bx + sway) * s, view.y + by * s, br * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ef476f';
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.arc(view.x + (-12 + i * 6 + sway) * s, view.y + (-40 - (i % 3) * 7) * s, 2.4 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Lamp post with a tick-flickering halo. */
export function drawLamp(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  ctx.strokeStyle = '#2b2b3d';
  ctx.lineWidth = 3.4 * s;
  ctx.beginPath();
  ctx.moveTo(view.x, view.y);
  ctx.lineTo(view.x, view.y - 46 * s);
  ctx.stroke();
  const glow = 0.75 + 0.25 * Math.sin(tick * 0.08 + object.phase);
  ctx.save();
  ctx.globalAlpha = 0.35 * glow;
  ctx.fillStyle = view.color;
  ctx.beginPath();
  ctx.arc(view.x, view.y - 50 * s, 16 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff6cf';
  ctx.beginPath();
  ctx.arc(view.x, view.y - 50 * s, 6 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2b3d';
  ctx.lineWidth = 1.6 * s;
  ctx.stroke();
}

/** Face painter: three expressions so face differences read clearly. */
export function drawFace(ctx, x, y, r, face) {
  ctx.fillStyle = '#2b2b3d';
  ctx.beginPath();
  ctx.arc(x - r * 0.34, y - r * 0.1, r * 0.11, 0, Math.PI * 2);
  ctx.arc(x + r * 0.34, y - r * 0.1, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2b3d';
  ctx.lineWidth = Math.max(1.2, r * 0.09);
  ctx.beginPath();
  if (face === 1) {
    ctx.arc(x, y + r * 0.34, r * 0.2, 0, Math.PI * 2);
  } else if (face === 2) {
    ctx.moveTo(x - r * 0.3, y + r * 0.42);
    ctx.lineTo(x + r * 0.3, y + r * 0.42);
  } else {
    ctx.arc(x, y + r * 0.16, r * 0.34, 0.15 * Math.PI, 0.85 * Math.PI);
  }
  ctx.stroke();
  ctx.fillStyle = '#ff9e9e';
  ctx.beginPath();
  ctx.arc(x - r * 0.55, y + r * 0.2, r * 0.13, 0, Math.PI * 2);
  ctx.arc(x + r * 0.55, y + r * 0.2, r * 0.13, 0, Math.PI * 2);
  ctx.fill();
}

/** Little person with hat, patterned shirt and an expressive face. */
export function drawPerson(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  const bob = Math.sin(tick * 0.05 + object.phase) * 1.2;
  const y = view.y + bob * 0.3;
  ctx.fillStyle = '#2b2b3d';
  ctx.fillRect(view.x - 7 * s, y - 14 * s, 5 * s, 14 * s);
  ctx.fillRect(view.x + 2 * s, y - 14 * s, 5 * s, 14 * s);
  ctx.fillStyle = view.color;
  roundRect(ctx, view.x - 10 * s, y - 34 * s, 20 * s, 22 * s, 5 * s);
  ctx.fill();
  if (view.pattern === 1) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(view.x - 10 * s, y - 28 * s, 20 * s, 3 * s);
    ctx.fillRect(view.x - 10 * s, y - 21 * s, 20 * s, 3 * s);
  } else if (view.pattern === 2) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(view.x, y - 24 * s, 3.4 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath();
  ctx.arc(view.x, y - 43 * s, 9.5 * s, 0, Math.PI * 2);
  ctx.fill();
  drawFace(ctx, view.x, y - 43 * s, 9.5 * s, view.face);
  ctx.fillStyle = shade(view.color, -40);
  if (object.variant % 2 === 0) {
    ctx.fillRect(view.x - 11 * s, y - 53 * s, 22 * s, 3.4 * s);
    ctx.fillRect(view.x - 6 * s, y - 59 * s, 12 * s, 6 * s);
  } else {
    ctx.beginPath();
    ctx.arc(view.x, y - 50 * s, 9 * s, Math.PI, 0);
    ctx.fill();
  }
  // Scarf tail hangs on the facing side, so a flip difference reads at a glance.
  const dir = view.flip ? -1 : 1;
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  ctx.moveTo(view.x + dir * 8 * s, y - 34 * s);
  ctx.lineTo(view.x + dir * 15 * s, y - 20 * s);
  ctx.lineTo(view.x + dir * 7 * s, y - 19 * s);
  ctx.closePath();
  ctx.fill();
}

/** Round-bodied animal: cat, panda or bird by variant, with spots and tail. */
export function drawAnimal(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  const dir = view.flip ? -1 : 1;
  const hop = Math.abs(Math.sin(tick * 0.04 + object.phase)) * 2;
  const y = view.y - hop;
  ctx.fillStyle = view.color;
  ctx.beginPath();
  ctx.ellipse(view.x, y - 12 * s, 16 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  if (view.pattern !== 0) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(view.x - 4 * s, y - 14 * s, 6 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(view.x + 7 * s, y - 9 * s, 4.4 * s, 3 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = shade(view.color, -30);
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(view.x - dir * 15 * s, y - 14 * s);
  ctx.quadraticCurveTo(view.x - dir * 24 * s, y - 24 * s, view.x - dir * 20 * s, y - 30 * s);
  ctx.stroke();
  ctx.fillStyle = view.color;
  ctx.beginPath();
  ctx.arc(view.x + dir * 14 * s, y - 20 * s, 8.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(view.x + dir * 9 * s, y - 27 * s);
  ctx.lineTo(view.x + dir * 11 * s, y - 33 * s);
  ctx.lineTo(view.x + dir * 15 * s, y - 27 * s);
  ctx.moveTo(view.x + dir * 16 * s, y - 27 * s);
  ctx.lineTo(view.x + dir * 20 * s, y - 32 * s);
  ctx.lineTo(view.x + dir * 21 * s, y - 26 * s);
  ctx.fill();
  drawFace(ctx, view.x + dir * 15 * s, y - 20 * s, 7.5 * s, view.face);
  ctx.fillStyle = '#2b2b3d';
  ctx.fillRect(view.x - 10 * s, y - 3 * s, 5 * s, 3.4 * s);
  ctx.fillRect(view.x + 5 * s, y - 3 * s, 5 * s, 3.4 * s);
}

/** Wooden sign board with readable text or a big number. */
export function drawSignBoard(ctx, x, y, text, fontSize, boardColor) {
  ctx.font = `bold ${fontSize}px system-ui, sans-serif`;
  const w = Math.max(34, ctx.measureText(text).width + 12);
  ctx.fillStyle = boardColor || '#7a4a21';
  roundRect(ctx, x - w / 2, y - fontSize * 0.85, w, fontSize * 1.5, 3);
  ctx.fill();
  ctx.fillStyle = '#fff8e6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y - fontSize * 0.08);
}

/** Standalone sign post, board painted in the object's colour. */
export function drawSign(ctx, object, view) {
  const s = object.scale * view.scale;
  ctx.fillStyle = '#5b3a24';
  ctx.fillRect(view.x - 2 * s, view.y - 34 * s, 4 * s, 34 * s);
  drawSignBoard(ctx, view.x, view.y - 40 * s, view.sign, 11 * s, shade(view.color, -24));
}

/** Clock tower with tick-driven hands (identical on both panels). */
export function drawClock(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  drawIsoBox(ctx, view.x, view.y, 40 * s, 92 * s, view.color, shade(view.color, -36), shade(view.color, 24));
  ctx.fillStyle = shade(view.color, -60);
  ctx.beginPath();
  ctx.moveTo(view.x - 24 * s, view.y - 92 * s);
  ctx.lineTo(view.x, view.y - 112 * s);
  ctx.lineTo(view.x + 24 * s, view.y - 92 * s);
  ctx.closePath();
  ctx.fill();
  const cy = view.y - 72 * s;
  ctx.fillStyle = '#fff8e6';
  ctx.beginPath();
  ctx.arc(view.x, cy, 13 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2b3d';
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  const minute = (tick * 0.01 + object.phase) % (Math.PI * 2);
  const hour = minute / 12 + 1.2;
  ctx.beginPath();
  ctx.moveTo(view.x, cy);
  ctx.lineTo(view.x + Math.sin(hour) * 7 * s, cy - Math.cos(hour) * 7 * s);
  ctx.moveTo(view.x, cy);
  ctx.lineTo(view.x + Math.sin(minute) * 10 * s, cy - Math.cos(minute) * 10 * s);
  ctx.stroke();
  ctx.fillStyle = '#3a2a20';
  ctx.fillRect(view.x - 5 * s, view.y - 16 * s, 10 * s, 16 * s);
}

/** Fountain with animated arcs and droplets. */
export function drawFountain(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  ctx.fillStyle = '#9db2ce';
  ctx.beginPath();
  ctx.ellipse(view.x, view.y - 6 * s, 30 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = view.color;
  ctx.beginPath();
  ctx.ellipse(view.x, view.y - 8 * s, 24 * s, 7 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7d93b2';
  ctx.fillRect(view.x - 4 * s, view.y - 34 * s, 8 * s, 28 * s);
  ctx.strokeStyle = '#aee9ff';
  ctx.lineWidth = 2 * s;
  for (let i = -1; i <= 1; i += 1) {
    const wobble = Math.sin(tick * 0.09 + i + object.phase) * 2;
    ctx.beginPath();
    ctx.moveTo(view.x, view.y - 34 * s);
    ctx.quadraticCurveTo(view.x + i * 16 * s, view.y - 48 * s + wobble, view.x + i * 24 * s, view.y - 10 * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 4; i += 1) {
    const dy = ((tick * 0.7 + i * 9 + object.phase) % 26) * s;
    ctx.beginPath();
    ctx.arc(view.x + (i - 1.5) * 9 * s, view.y - 40 * s + dy, 1.7 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Sail boat bobbing on tick waves; flip mirrors the sail. */
export function drawBoat(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  const dir = view.flip ? -1 : 1;
  const bob = Math.sin(tick * 0.03 + object.phase) * 2.2;
  const y = view.y + bob;
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.moveTo(view.x - 30 * s, y - 10 * s);
  ctx.lineTo(view.x + 30 * s, y - 10 * s);
  ctx.lineTo(view.x + 20 * s, y + 2 * s);
  ctx.lineTo(view.x - 20 * s, y + 2 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5b3a24';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(view.x, y - 10 * s);
  ctx.lineTo(view.x, y - 52 * s);
  ctx.stroke();
  ctx.fillStyle = view.color;
  ctx.beginPath();
  ctx.moveTo(view.x, y - 52 * s);
  ctx.lineTo(view.x, y - 14 * s);
  ctx.lineTo(view.x + dir * 24 * s, y - 14 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(view.x, y - 48 * s);
  ctx.lineTo(view.x, y - 16 * s);
  ctx.lineTo(view.x - dir * 15 * s, y - 16 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  ctx.moveTo(view.x, y - 52 * s);
  ctx.lineTo(view.x + dir * 10 * s, y - 49 * s);
  ctx.lineTo(view.x, y - 46 * s);
  ctx.fill();
}

/** Steam cart with turning wheels and tick smoke puffs. */
export function drawVehicle(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  const dir = view.flip ? -1 : 1;
  drawIsoBox(ctx, view.x, view.y - 10 * s, 66 * s, 30 * s, view.color, shade(view.color, -36), shade(view.color, 24));
  ctx.fillStyle = '#2b2b3d';
  for (const wx of [-20, 0, 20]) {
    ctx.beginPath();
    ctx.arc(view.x + wx * s, view.y - 6 * s, 7 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4 * s;
    const a = tick * 0.05 + wx;
    ctx.beginPath();
    ctx.moveTo(view.x + wx * s, view.y - 6 * s);
    ctx.lineTo(view.x + (wx + Math.cos(a) * 5) * s, view.y + (-6 + Math.sin(a) * 5) * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a2a20';
  ctx.fillRect(view.x + dir * 22 * s - 4 * s, view.y - 56 * s, 8 * s, 16 * s);
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 3; i += 1) {
    const rise = ((tick * 0.5 + i * 14 + object.phase) % 34) * s;
    ctx.beginPath();
    ctx.arc(view.x + dir * 22 * s + rise * 0.3 * dir, view.y - 58 * s - rise, (4 + rise * 0.12) * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  drawWindows(ctx, view.x, view.y - 10 * s, 66 * s, 30 * s, view.pattern, '#ffe9a3');
}

/** Aquarium tank: glass, fish, coral and rising bubbles. */
export function drawTank(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#aee9ff';
  ctx.fillRect(view.x - 34 * s, view.y - 58 * s, 68 * s, 58 * s);
  ctx.restore();
  ctx.strokeStyle = '#dff6ff';
  ctx.lineWidth = 2.4 * s;
  ctx.strokeRect(view.x - 34 * s, view.y - 58 * s, 68 * s, 58 * s);
  for (let i = 0; i < 3; i += 1) {
    const fx = view.x + Math.sin(tick * 0.02 + i * 2 + object.phase) * 20 * s;
    const fy = view.y - (18 + i * 13) * s + Math.cos(tick * 0.03 + i) * 2 * s;
    const dir = Math.cos(tick * 0.02 + i * 2 + object.phase) >= 0 ? 1 : -1;
    ctx.fillStyle = view.color;
    ctx.beginPath();
    ctx.ellipse(fx, fy, 8 * s, 4.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx - dir * 7 * s, fy);
    ctx.lineTo(fx - dir * 12 * s, fy - 4 * s);
    ctx.lineTo(fx - dir * 12 * s, fy + 4 * s);
    ctx.fill();
    ctx.fillStyle = '#2b2b3d';
    ctx.beginPath();
    ctx.arc(fx + dir * 4 * s, fy - 1 * s, 1.3 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ff8fa3';
  ctx.beginPath();
  ctx.moveTo(view.x - 26 * s, view.y);
  ctx.lineTo(view.x - 20 * s, view.y - 12 * s);
  ctx.lineTo(view.x - 14 * s, view.y);
  ctx.lineTo(view.x + 18 * s, view.y - 9 * s);
  ctx.lineTo(view.x + 26 * s, view.y);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 4; i += 1) {
    const by = view.y - (((tick * 0.6 + i * 13 + object.phase) % 48) * s);
    ctx.beginPath();
    ctx.arc(view.x + (i - 1.5) * 13 * s, by, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Library shelf with three rows of colourful books. */
export function drawShelf(ctx, object, view) {
  const s = object.scale * view.scale;
  drawIsoBox(ctx, view.x, view.y, 58 * s, 72 * s, '#7a4a21', '#5b3a24', '#96603a');
  const bookColors = ['#e63946', '#ffd166', '#2a9d8f', '#4361ee', '#f72585', '#06d6a0'];
  for (let row = 0; row < 3; row += 1) {
    for (let i = 0; i < 7; i += 1) {
      ctx.fillStyle = bookColors[(i + row * 2 + (view.pattern === 2 ? 1 : 0)) % bookColors.length];
      const lean = view.pattern === 1 && i === 6 ? 3 * s : 0;
      ctx.fillRect(view.x - 24 * s + i * 7 * s + lean, view.y - 64 * s + row * 21 * s, 5.4 * s, 15 * s);
    }
    ctx.fillStyle = '#5b3a24';
    ctx.fillRect(view.x - 26 * s, view.y - 48 * s + row * 21 * s, 52 * s, 3 * s);
  }
  drawSignBoard(ctx, view.x, view.y - 78 * s, view.sign, 9 * s);
}

/** Ferris wheel turning on ticks with swinging gondolas. */
export function drawRide(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  const cy = view.y - 52 * s;
  ctx.strokeStyle = '#5b3a24';
  ctx.lineWidth = 3.4 * s;
  ctx.beginPath();
  ctx.moveTo(view.x - 20 * s, view.y);
  ctx.lineTo(view.x, cy);
  ctx.lineTo(view.x + 20 * s, view.y);
  ctx.stroke();
  const spin = tick * 0.008 + object.phase * 0.01;
  ctx.strokeStyle = view.color;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.arc(view.x, cy, 34 * s, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i += 1) {
    const a = spin + (i * Math.PI) / 3;
    const gx = view.x + Math.cos(a) * 34 * s;
    const gy = cy + Math.sin(a) * 34 * s;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.moveTo(view.x, cy);
    ctx.lineTo(gx, gy);
    ctx.stroke();
    ctx.fillStyle = ['#ef476f', '#ffd166', '#06d6a0', '#4cc9f0', '#f78c6b', '#c77dff'][i];
    roundRect(ctx, gx - 6 * s, gy - 2 * s, 12 * s, 9 * s, 3 * s);
    ctx.fill();
  }
  ctx.fillStyle = '#fff6cf';
  ctx.beginPath();
  ctx.arc(view.x, cy, 5 * s, 0, Math.PI * 2);
  ctx.fill();
}

/** Observatory dome with a telescope tube. */
export function drawTelescope(ctx, object, view) {
  const s = object.scale * view.scale;
  drawIsoBox(ctx, view.x, view.y, 56 * s, 38 * s, view.color, shade(view.color, -34), shade(view.color, 22));
  ctx.fillStyle = '#dfe7f5';
  ctx.beginPath();
  ctx.arc(view.x, view.y - 38 * s, 24 * s, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#8fa3c4';
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  const dir = view.flip ? -1 : 1;
  ctx.save();
  ctx.translate(view.x, view.y - 46 * s);
  ctx.rotate(dir * -0.6);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, -5 * s, 34 * s, 10 * s);
  ctx.fillStyle = '#2b2b3d';
  ctx.fillRect(30 * s, -6.4 * s, 6 * s, 12.8 * s);
  ctx.restore();
  drawWindows(ctx, view.x, view.y, 56 * s, 38 * s, view.pattern, '#ffe9a3');
}

/** Potted plant with layered leaves. */
export function drawPlant(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  const sway = Math.sin(tick * 0.03 + object.phase) * 1.4;
  ctx.fillStyle = '#c65d3b';
  ctx.beginPath();
  ctx.moveTo(view.x - 10 * s, view.y - 12 * s);
  ctx.lineTo(view.x + 10 * s, view.y - 12 * s);
  ctx.lineTo(view.x + 7 * s, view.y);
  ctx.lineTo(view.x - 7 * s, view.y);
  ctx.fill();
  ctx.strokeStyle = shade(view.color, -16);
  ctx.lineWidth = 2.6 * s;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(view.x, view.y - 12 * s);
    ctx.quadraticCurveTo(view.x + (i * 7 + sway) * s, view.y - 26 * s, view.x + (i * 10 + sway) * s, view.y - (30 - Math.abs(i) * 3) * s);
    ctx.stroke();
  }
  ctx.fillStyle = view.color;
  ctx.beginPath();
  ctx.arc(view.x + sway * s, view.y - 32 * s, 4 * s, 0, Math.PI * 2);
  ctx.fill();
}

/** Wooden crate with fruit, sometimes a balloon tied on top. */
export function drawCrate(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  drawIsoBox(ctx, view.x, view.y, 34 * s, 24 * s, '#b5835a', '#8a623f', '#cf9a6c');
  ctx.strokeStyle = '#6f452a';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(view.x - 17 * s, view.y - 24 * s);
  ctx.lineTo(view.x + 17 * s, view.y);
  ctx.moveTo(view.x + 17 * s, view.y - 24 * s);
  ctx.lineTo(view.x - 17 * s, view.y);
  ctx.stroke();
  ctx.fillStyle = view.color;
  ctx.fillRect(view.x - 17 * s, view.y - 14 * s, 34 * s, 4 * s);
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = ['#ef476f', '#ffd166', '#06d6a0', '#f78c6b'][(i + object.variant) % 4];
    ctx.beginPath();
    ctx.arc(view.x - 10 * s + i * 7 * s, view.y - 27 * s, 3.8 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (object.variant === 3) {
    const sway = Math.sin(tick * 0.04 + object.phase) * 2;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(view.x + 12 * s, view.y - 24 * s);
    ctx.quadraticCurveTo(view.x + (14 + sway) * s, view.y - 38 * s, view.x + (12 + sway) * s, view.y - 46 * s);
    ctx.stroke();
    ctx.fillStyle = view.color;
    ctx.beginPath();
    ctx.ellipse(view.x + (12 + sway) * s, view.y - 54 * s, 7 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Pennant banner string waving on ticks. */
export function drawBanner(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  ctx.strokeStyle = '#5b3a24';
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.moveTo(view.x - 36 * s, view.y);
  ctx.lineTo(view.x - 36 * s, view.y - 48 * s);
  ctx.moveTo(view.x + 36 * s, view.y);
  ctx.lineTo(view.x + 36 * s, view.y - 48 * s);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.4 * s;
  ctx.beginPath();
  ctx.moveTo(view.x - 36 * s, view.y - 48 * s);
  ctx.quadraticCurveTo(view.x, view.y - 40 * s, view.x + 36 * s, view.y - 48 * s);
  ctx.stroke();
  const flagColors = ['#ef476f', '#ffd166', '#06d6a0', '#4cc9f0', '#f78c6b', '#c77dff'];
  for (let i = 0; i < 6; i += 1) {
    const fx = view.x - 30 * s + i * 12 * s;
    const fy = view.y - 46 * s + Math.sin(i * 0.7) * 2 * s + Math.sin(tick * 0.05 + i + object.phase) * 1.2 * s;
    ctx.fillStyle = view.pattern === 2 ? view.color : view.pattern === 1 ? (i % 2 === 0 ? view.color : '#ffffff') : flagColors[(i + object.variant) % 6];
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + 10 * s, fy);
    ctx.lineTo(fx + 5 * s, fy + 10 * s);
    ctx.closePath();
    ctx.fill();
  }
}

/** Lighten or darken a #rrggbb colour by an amount. */
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amount);
  const g = clamp(((n >> 8) & 255) + amount);
  const b = clamp((n & 255) + amount);
  return `rgb(${r},${g},${b})`;
}

/** Resolve how one object looks on a panel after its difference mutation. */
export function viewFor(object, diff, side) {
  const view = {
    x: object.x, y: object.y, scale: 1, color: object.color,
    pattern: object.pattern, face: object.face, flip: object.flip,
    sign: object.sign, shadow: true, shadowLong: false, hidden: false,
  };
  if (side !== 'R' || !diff) return view;
  if (diff.kind === 'recolor') view.color = object.colorAlt === object.color ? '#ef476f' : object.colorAlt;
  if (diff.kind === 'vanish') view.hidden = true;
  if (diff.kind === 'shift') view.x = object.x + 16;
  if (diff.kind === 'resize') view.scale = 1.38;
  if (diff.kind === 'flip') view.flip = !object.flip;
  if (diff.kind === 'pattern') view.pattern = (object.pattern + 1) % 3;
  if (diff.kind === 'text') view.sign = object.signAlt;
  if (diff.kind === 'face') view.face = (object.face + 1) % 3;
  if (diff.kind === 'shadow') { view.shadowLong = true; }
  return view;
}

/** Dispatch to the painter for an object kind. */
export function drawObject(ctx, object, view, tick) {
  if (view.hidden) return;
  if (view.shadow) drawSoftShadow(ctx, view.x, view.y + 2, 44 * object.scale * view.scale, view.shadowLong);
  const painters = {
    building: drawBuilding, stall: drawStall, tree: drawTree, lamp: drawLamp,
    person: drawPerson, animal: drawAnimal, sign: drawSign, clock: drawClock,
    fountain: drawFountain, boat: drawBoat, vehicle: drawVehicle, tank: drawTank,
    shelf: drawShelf, ride: drawRide, telescope: drawTelescope, plant: drawPlant,
    crate: drawCrate, banner: drawBanner,
  };
  (painters[object.kind] || drawCrate)(ctx, object, view, tick);
}

/** Festive string lights sagging across the top of the diorama. */
export function drawStringLights(ctx, theme, tick) {
  ctx.save();
  ctx.strokeStyle = 'rgba(20,20,40,0.55)';
  ctx.lineWidth = 1.6;
  for (let strand = 0; strand < 2; strand += 1) {
    const y0 = 128 + strand * 16;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.quadraticCurveTo(PANEL_W / 2, y0 + 26, PANEL_W, y0);
    ctx.stroke();
    for (let i = 0; i < 14; i += 1) {
      const t = (i + 0.5) / 14;
      const x = t * PANEL_W;
      const y = y0 + Math.sin(t * Math.PI) * 20 + 3;
      const twinkle = 0.6 + 0.4 * Math.sin(tick * 0.07 + i * 1.7 + strand * 3);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = theme.accents[(i + strand * 3) % theme.accents.length];
      ctx.beginPath();
      ctx.arc(x, y, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Gold ring marker over a found difference, with a tick pulse. */
export function drawFoundRing(ctx, x, y, r, tick, fresh) {
  const pulse = fresh ? 1 + 0.12 * Math.sin(tick * 0.3) : 1;
  ctx.save();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4.5;
  ctx.shadowColor = '#ffb703';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(x, y - 12, r * 0.72 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, y - 12, r * 0.72 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#06d6a0';
  ctx.beginPath();
  ctx.arc(x + r * 0.5, y - 12 - r * 0.5, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x + r * 0.5 - 3.4, y - 12 - r * 0.5);
  ctx.lineTo(x + r * 0.5 - 1, y - 12 - r * 0.5 + 2.6);
  ctx.lineTo(x + r * 0.5 + 3.6, y - 12 - r * 0.5 - 2.8);
  ctx.stroke();
  ctx.restore();
}

/**
 * Paint one full panel into ctx at the current transform.
 * `marks` carries found flags, hint pulses and reveal rings for this panel.
 */
export function drawPanel(ctx, scene, side, tick, marks) {
  const theme = scene.theme;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PANEL_W, PANEL_H);
  ctx.clip();
  drawSkyAndSkyline(ctx, theme, tick);
  drawIsoGround(ctx, theme, tick);
  drawStringLights(ctx, theme, tick);
  const diffByObject = new Map(scene.diffs.map((d) => [d.objectIndex, d]));
  for (let i = 0; i < scene.objects.length; i += 1) {
    drawObject(ctx, scene.objects[i], viewFor(scene.objects[i], diffByObject.get(i), side), tick);
  }
  if (side === 'R') {
    for (const diff of scene.diffs) {
      if (diff.kind === 'appear' && diff.extra) {
        drawObject(ctx, diff.extra, viewFor(diff.extra, null, 'L'), tick);
      }
    }
  }
  if (marks) {
    if (marks.pulseQuadrant >= 0 && tick <= marks.pulseUntilTick) {
      const qx = (marks.pulseQuadrant % 2) * (PANEL_W / 2);
      const qy = Math.floor(marks.pulseQuadrant / 2) * (PANEL_H / 2);
      ctx.save();
      ctx.globalAlpha = 0.24 + 0.1 * Math.sin(tick * 0.2);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(qx, qy, PANEL_W / 2, PANEL_H / 2);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 4.5;
      ctx.strokeRect(qx + 3, qy + 3, PANEL_W / 2 - 6, PANEL_H / 2 - 6);
      ctx.restore();
    }
    for (const diff of scene.diffs) {
      if (marks.found[diff.id]) drawFoundRing(ctx, diff.x, diff.y, diff.r, tick, marks.freshId === diff.id);
      if (marks.revealId === diff.id && tick <= marks.revealUntilTick) {
        ctx.save();
        ctx.strokeStyle = '#4cc9f0';
        ctx.lineWidth = 3.4;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(diff.x, diff.y - 12, diff.r * 0.8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (marks.missMark && tick - marks.missMark.tick < 40) {
      ctx.save();
      ctx.strokeStyle = '#ef476f';
      ctx.lineWidth = 4;
      const { x, y } = marks.missMark;
      ctx.beginPath();
      ctx.moveTo(x - 9, y - 9);
      ctx.lineTo(x + 9, y + 9);
      ctx.moveTo(x + 9, y - 9);
      ctx.lineTo(x - 9, y + 9);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}

/** Sync Lens: a circular 3x magnifier over a panel point, kept inside the panel. */
export function drawSyncLens(ctx, scene, side, tick, rawX, rawY, marks) {
  const radius = 74;
  const lensX = Math.max(radius + 2, Math.min(PANEL_W - radius - 2, rawX));
  const lensY = Math.max(radius + 24, Math.min(PANEL_H - radius - 2, rawY));
  ctx.save();
  ctx.beginPath();
  ctx.arc(lensX, lensY, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(lensX, lensY);
  ctx.scale(3, 3);
  ctx.translate(-lensX, -lensY);
  drawPanel(ctx, scene, side, tick, marks);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(lensX, lensY, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, lensX - 26, lensY - radius - 22, 52, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#2b2b3d';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('3x LENS', lensX, lensY - radius - 12);
  ctx.restore();
}

/** Sparkle burst particles for a fresh find. */
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p.age / 36);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x + p.vx * p.age, p.y + p.vy * p.age + p.age * p.age * 0.06, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Frame a panel with a chunky border and corner rivets. */
export function drawPanelFrame(ctx, x, y, w, h, label) {
  ctx.save();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 5;
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 14);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, x + 12, y - 16, 86, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#2b2b3d';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 55, y - 3);
  ctx.restore();
}
