// The layered diorama painter of Doppel Dioramas II.
// Both panels run the same code; the right panel applies each difference
// mutation through mutations.js. Scenes are painted back to front: sky and
// weather, twin hill ridges, a lit skyline, rooftop silhouettes, a
// perspective plaza with a central path and puddles, then thirty-six large
// props with soft shadows and glow, foreground framing leaves, and finally
// an identical grain-and-vignette finish so the twins share one texture.
import { PANEL_H, PANEL_W } from './scenes.js';
import { applyMutation } from './mutations.js';

export const PANEL_SCALE_X = 608 / PANEL_W;
export const PANEL_SCALE_Y = 548 / PANEL_H;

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

/** Lighten or darken a #rrggbb colour by an amount. */
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amount);
  const g = clamp(((n >> 8) & 255) + amount);
  const b = clamp((n & 255) + amount);
  return `rgb(${r},${g},${b})`;
}

/** Soft ellipse shadow under an object; `long` stretches it for shadow differences. */
export function drawSoftShadow(ctx, x, y, w, long) {
  ctx.save();
  ctx.globalAlpha = long ? 0.42 : 0.3;
  ctx.fillStyle = '#10101c';
  ctx.beginPath();
  ctx.ellipse(x + (long ? 30 : 4), y, w * (long ? 1.0 : 0.58), w * 0.17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Sky gradient, sun or moon, stars, clouds and mood weather (rain, rays). */
export function drawSkyAndWeather(ctx, theme, tick) {
  ctx.fillStyle = verticalGradient(ctx, 0, 210, theme.sky[0], theme.sky[1]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  const night = theme.mood === 'night' || theme.mood === 'indoor';
  ctx.save();
  ctx.fillStyle = night ? '#f8f4d8' : '#fff3b0';
  ctx.beginPath();
  ctx.arc(478, 54, night ? 22 : 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.arc(478, 54, night ? 34 : 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (night) {
    ctx.fillStyle = theme.sky[0];
    ctx.beginPath();
    ctx.arc(490, 46, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 34; i += 1) {
      const sx = (i * 67 + 23) % PANEL_W;
      const sy = (i * 41 + 9) % 130;
      ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(tick * 0.02 + i));
      ctx.fillRect(sx, sy, 3, 3);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (theme.mood === 'underwater') {
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#dff6ff';
    for (let i = 0; i < 4; i += 1) {
      const x = 60 + i * 130 + Math.sin(tick * 0.01 + i) * 8;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 34, 0);
      ctx.lineTo(x + 86, 210);
      ctx.lineTo(x + 30, 210);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha = theme.mood === 'rain' ? 0.55 : 0.8;
  ctx.fillStyle = theme.mood === 'rain' ? '#c9d6e8' : '#ffffff';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 173 + tick * 0.12) % (PANEL_W + 160)) - 80;
    const cy = 30 + i * 24;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 44, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 28, cy + 4, 30, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (theme.mood === 'rain') {
    ctx.save();
    ctx.strokeStyle = 'rgba(220,238,255,0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 46; i += 1) {
      const rx = (i * 53 + ((tick * 3 + i * 7) % 40)) % PANEL_W;
      const ry = (i * 89 + tick * 4) % 300;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 16);
    }
    ctx.stroke();
    ctx.restore();
  }
}

/** Two hill ridges and a lit skyline silhouette behind the diorama. */
export function drawHillsAndSkyline(ctx, theme) {
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = shade(theme.sky[1], -30);
  ctx.beginPath();
  ctx.moveTo(0, 176);
  for (let x = 0; x <= PANEL_W; x += 28) ctx.lineTo(x, 150 + Math.sin(x * 0.02 + 1.4) * 16);
  ctx.lineTo(PANEL_W, 196);
  ctx.lineTo(0, 196);
  ctx.fill();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#141428';
  ctx.beginPath();
  ctx.moveTo(0, 196);
  for (let x = 0; x <= PANEL_W; x += 28) ctx.lineTo(x, 178 + Math.sin(x * 0.03) * 10);
  ctx.lineTo(PANEL_W, 210);
  ctx.lineTo(0, 210);
  ctx.fill();
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 9; i += 1) {
    const bw = 52 + ((i * 37) % 34);
    const bh = 62 + ((i * 53) % 74);
    const bx = i * 64 - 8;
    ctx.fillRect(bx, 196 - bh, bw, bh);
    ctx.beginPath();
    ctx.moveTo(bx - 2, 196 - bh);
    ctx.lineTo(bx + bw / 2, 176 - bh);
    ctx.lineTo(bx + bw + 2, 196 - bh);
    ctx.fill();
  }
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = '#ffe9a3';
  for (let i = 0; i < 42; i += 1) {
    const wx = (i * 61 + 17) % PANEL_W;
    const wy = 118 + ((i * 47) % 66);
    if ((i * 7) % 3 !== 0) ctx.fillRect(wx, wy, 5, 6);
  }
  ctx.restore();
}

/** Perspective plaza: widening tile rows, a central path, puddles, flowers. */
export function drawPlazaGround(ctx, theme, tick) {
  ctx.fillStyle = verticalGradient(ctx, 168, PANEL_H, theme.ground[1], theme.ground[0]);
  ctx.fillRect(0, 168, PANEL_W, PANEL_H - 168);
  let y = 176;
  let rowH = 13;
  let row = 0;
  while (y < PANEL_H) {
    const tileW = 34 + row * 7;
    for (let x = -tileW; x < PANEL_W + tileW; x += tileW) {
      ctx.fillStyle = (row + Math.round(x / tileW)) % 2 === 0 ? theme.ground[0] : theme.ground[1];
      ctx.fillRect(x + (row % 2 ? tileW / 2 : 0), y, tileW - 1.5, rowH - 1.5);
    }
    y += rowH;
    rowH += 3.4;
    row += 1;
  }
  // Central walking path converging to the skyline.
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = '#fff8e6';
  ctx.beginPath();
  ctx.moveTo(248, 190);
  ctx.lineTo(312, 190);
  ctx.lineTo(392, PANEL_H);
  ctx.lineTo(168, PANEL_H);
  ctx.fill();
  ctx.restore();
  // Puddles with a slow shimmer, identical on both panels.
  for (let i = 0; i < 4; i += 1) {
    const px = 80 + i * 132 + ((i * 37) % 30);
    const py = 330 + ((i * 53) % 120);
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#dff6ff';
    ctx.beginPath();
    ctx.ellipse(px, py, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.5 + 0.2 * Math.sin(tick * 0.05 + i * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px - 20, py - 1.5, 16, 2.4);
    ctx.fillRect(px + 6, py + 1.5, 12, 2);
    ctx.restore();
  }
  for (let i = 0; i < 30; i += 1) {
    const fx = (i * 97 + 31) % PANEL_W;
    const fy = 210 + ((i * 61) % 270);
    ctx.fillStyle = '#2f7d3c';
    ctx.fillRect(fx - 1, fy, 2, 7);
    ctx.fillStyle = theme.accents[i % theme.accents.length];
    ctx.beginPath();
    ctx.arc(fx, fy - 2, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(fx, fy - 2, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 172);
  ctx.lineTo(PANEL_W, 172);
  ctx.stroke();
  ctx.restore();
}

/** Festive string lights with big glowing bulbs sagging across the top. */
export function drawStringLights(ctx, theme, tick) {
  ctx.save();
  ctx.strokeStyle = 'rgba(20,20,40,0.6)';
  ctx.lineWidth = 2;
  for (let strand = 0; strand < 2; strand += 1) {
    const y0 = 132 + strand * 20;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.quadraticCurveTo(PANEL_W / 2, y0 + 32, PANEL_W, y0);
    ctx.stroke();
    for (let i = 0; i < 12; i += 1) {
      const t = (i + 0.5) / 12;
      const x = t * PANEL_W;
      const y = y0 + Math.sin(t * Math.PI) * 25 + 4;
      const twinkle = 0.65 + 0.35 * Math.sin(tick * 0.07 + i * 1.7 + strand * 3);
      ctx.globalAlpha = 0.3 * twinkle;
      ctx.fillStyle = theme.accents[(i + strand * 3) % theme.accents.length];
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = twinkle;
      ctx.beginPath();
      ctx.arc(x, y, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x - 1.4, y - 1.4, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Foreground framing: big leaves and lanterns in the bottom corners. */
export function drawForegroundFrame(ctx, theme) {
  ctx.save();
  for (const side of [0, 1]) {
    const baseX = side === 0 ? 6 : PANEL_W - 6;
    const dir = side === 0 ? 1 : -1;
    ctx.fillStyle = shade(theme.ground[0], -26);
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(baseX + dir * (10 + i * 9), PANEL_H - 8 - i * 5, 22 - i * 3, 9, dir * -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = theme.accents[side % theme.accents.length];
    ctx.beginPath();
    ctx.ellipse(baseX + dir * 16, PANEL_H - 34, 9, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b2b3d';
    ctx.fillRect(baseX + dir * 16 - 4, PANEL_H - 48, 8, 4);
  }
  ctx.restore();
}

/** Identical film grain and vignette finish shared by both twin panels. */
export function drawGrainAndVignette(ctx) {
  ctx.save();
  for (let i = 0; i < 260; i += 1) {
    const gx = (i * 197 + ((i * i * 31) % 97)) % PANEL_W;
    const gy = (i * 149 + ((i * i * 17) % 89)) % PANEL_H;
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#000000';
    ctx.fillRect(gx, gy, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
  const vignette = ctx.createRadialGradient(PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.42, PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.86);
  vignette.addColorStop(0, 'rgba(10,10,24,0)');
  vignette.addColorStop(1, 'rgba(10,10,24,0.26)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  ctx.restore();
}

/** Isometric box with lit top, front and side faces. */
export function drawIsoBox(ctx, x, y, w, h, color, dark, light) {
  const d = w * 0.3;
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

/**
 * Window grid: the first `lit` windows glow, the rest sit dark, so a
 * lit-window mutation changes the whole row at a glance. Pattern swaps
 * square panes for striped or round ones.
 */
export function drawWindows(ctx, x, y, w, h, pattern, litCount, color) {
  const cols = 4;
  const rows = 3;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const index = r * cols + c;
      const wx = x - w / 2 + 8 + c * ((w - 16) / cols);
      const wy = y - h + 9 + r * ((h - 24) / rows);
      const ww = (w - 16) / cols - 5;
      const wh = (h - 24) / rows - 5;
      const lit = index < litCount;
      ctx.fillStyle = lit ? color : '#232336';
      if (pattern === 2) {
        ctx.beginPath();
        ctx.arc(wx + ww / 2, wy + wh / 2, Math.min(ww, wh) * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(wx, wy, ww, wh);
        if (pattern === 1) {
          ctx.fillStyle = '#232336';
          ctx.fillRect(wx, wy + wh * 0.42, ww, 2.6);
        }
      }
      if (lit) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(wx + 1.5, wy + 1.5, 3, wh - 3);
      }
    }
  }
}

/** Wooden sign board with big readable text. */
export function drawSignBoard(ctx, x, y, text, fontSize, boardColor) {
  ctx.font = `bold ${fontSize}px system-ui, sans-serif`;
  const w = Math.max(44, ctx.measureText(text).width + 16);
  ctx.fillStyle = boardColor || '#7a4a21';
  roundRect(ctx, x - w / 2, y - fontSize * 0.9, w, fontSize * 1.65, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,248,230,0.7)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#fff8e6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y - fontSize * 0.05);
}

/** A shop or house with tiled roof, striped awning, lit windows and a word sign. */
export function drawBuilding(ctx, object, view) {
  const s = object.scale * view.scale;
  const w = 86 * s;
  const h = 86 * s;
  drawIsoBox(ctx, view.x, view.y, w, h, view.color, shade(view.color, -40), shade(view.color, 28));
  // Tiled roof with ridge lines.
  ctx.fillStyle = shade(view.color, -58);
  ctx.beginPath();
  ctx.moveTo(view.x - w / 2 - 6, view.y - h);
  ctx.lineTo(view.x, view.y - h - 27 * s);
  ctx.lineTo(view.x + w / 2 + 6, view.y - h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6 * s;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(view.x - w / 2 + i * 4 * s, view.y - h + i * 2 * s);
    ctx.lineTo(view.x, view.y - h - 27 * s + i * 6 * s);
    ctx.lineTo(view.x + w / 2 - i * 4 * s, view.y - h + i * 2 * s);
    ctx.stroke();
  }
  // Chimney with a smoke curl.
  ctx.fillStyle = '#5b3a24';
  ctx.fillRect(view.x + 22 * s, view.y - h - 22 * s, 9 * s, 16 * s);
  drawWindows(ctx, view.x, view.y - 14 * s, w, h - 16 * s, view.pattern, view.lit, '#ffe9a3');
  // Striped shop awning over the door; pattern swaps its stripe rhythm.
  const awnY = view.y - 30 * s;
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = view.pattern === 2 ? (i % 2 === 0 ? '#ffffff' : view.color) : (i % 2 === 0 ? view.color : '#ffffff');
    ctx.beginPath();
    ctx.moveTo(view.x - 27 * s + i * 9 * s, awnY);
    ctx.lineTo(view.x - 22.5 * s + i * 9 * s, awnY - 8 * s);
    ctx.lineTo(view.x - 18 * s + i * 9 * s, awnY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#3a2a20';
  ctx.fillRect(view.x - 8 * s, view.y - 26 * s, 16 * s, 26 * s);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(view.x + 4.5 * s, view.y - 13 * s, 2 * s, 0, Math.PI * 2);
  ctx.fill();
  drawSignBoard(ctx, view.x, view.y - h - 34 * s, view.sign, 12.5 * s);
}

/** Market stall: striped canopy, counter and a countable row of goods. */
export function drawStall(ctx, object, view) {
  const s = object.scale * view.scale;
  drawIsoBox(ctx, view.x, view.y, 76 * s, 34 * s, '#8a5a3b', '#6f452a', '#a5714b');
  const goods = ['#ef476f', '#ffd166', '#06d6a0', '#4cc9f0', '#f78c6b', '#c77dff', '#ffffff'];
  for (let i = 0; i < view.count; i += 1) {
    ctx.fillStyle = goods[(i + object.variant) % goods.length];
    ctx.beginPath();
    ctx.arc(view.x - 27 * s + i * 9.5 * s, view.y - 40 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.arc(view.x - 29 * s + i * 9.5 * s, view.y - 42 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#5b3a24';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(view.x - 38 * s, view.y - 32 * s);
  ctx.lineTo(view.x - 38 * s, view.y - 70 * s);
  ctx.moveTo(view.x + 38 * s, view.y - 32 * s);
  ctx.lineTo(view.x + 38 * s, view.y - 70 * s);
  ctx.stroke();
  const canopyW = 92 * s;
  if (view.pattern === 2) {
    ctx.fillStyle = view.color;
    ctx.beginPath();
    ctx.moveTo(view.x - canopyW / 2, view.y - 68 * s);
    ctx.lineTo(view.x, view.y - 90 * s);
    ctx.lineTo(view.x + canopyW / 2, view.y - 68 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath();
      ctx.arc(view.x - 33 * s + i * 11 * s, view.y - 73 * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? view.color : '#ffffff';
      const x0 = view.x - canopyW / 2 + i * (canopyW / 6);
      ctx.beginPath();
      ctx.moveTo(x0, view.y - 68 * s);
      ctx.lineTo(x0 + canopyW / 12, view.y - 88 * s);
      ctx.lineTo(x0 + canopyW / 6, view.y - 68 * s);
      ctx.closePath();
      ctx.fill();
    }
  }
  drawSignBoard(ctx, view.x, view.y - 98 * s, view.sign, 12.5 * s);
}

/** Tree with layered foliage, a countable fruit crop and an accessory. */
export function drawTree(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  const sway = Math.sin(tick * 0.02 + object.phase) * 2;
  ctx.fillStyle = '#6f452a';
  ctx.fillRect(view.x - 4.5 * s, view.y - 36 * s, 9 * s, 36 * s);
  ctx.strokeStyle = '#6f452a';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(view.x, view.y - 30 * s);
  ctx.lineTo(view.x - 16 * s, view.y - 44 * s);
  ctx.moveTo(view.x, view.y - 32 * s);
  ctx.lineTo(view.x + 16 * s, view.y - 46 * s);
  ctx.stroke();
  const blobs = [[0, -62, 29], [-22, -48, 20], [22, -48, 20], [0, -84, 20]];
  for (const [bx, by, br] of blobs) {
    ctx.fillStyle = shade(view.color, by === -84 ? 20 : by === -62 ? 6 : -6);
    ctx.beginPath();
    ctx.arc(view.x + (bx + sway) * s, view.y + by * s, br * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ef476f';
  for (let i = 0; i < view.count; i += 1) {
    const fx = view.x + (-20 + i * 7 + sway) * s;
    const fy = view.y + (-56 - (i % 3) * 10) * s;
    ctx.beginPath();
    ctx.arc(fx, fy, 3.6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2f7d3c';
    ctx.fillRect(fx - 0.8 * s, fy - 6 * s, 1.6 * s, 3 * s);
    ctx.fillStyle = '#ef476f';
  }
  if (view.accessory === 1) {
    // Bird nest with two eggs tucked in the branches.
    ctx.fillStyle = '#8a623f';
    ctx.beginPath();
    ctx.ellipse(view.x + 14 * s, view.y - 52 * s, 9 * s, 4.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#aee9ff';
    ctx.beginPath();
    ctx.arc(view.x + 11 * s, view.y - 55 * s, 3 * s, 0, Math.PI * 2);
    ctx.arc(view.x + 17 * s, view.y - 55 * s, 3 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (view.accessory === 2) {
    // Festival bow tied to the trunk.
    ctx.fillStyle = '#f72585';
    ctx.beginPath();
    ctx.moveTo(view.x, view.y - 26 * s);
    ctx.lineTo(view.x - 10 * s, view.y - 32 * s);
    ctx.lineTo(view.x - 10 * s, view.y - 20 * s);
    ctx.moveTo(view.x, view.y - 26 * s);
    ctx.lineTo(view.x + 10 * s, view.y - 32 * s);
    ctx.lineTo(view.x + 10 * s, view.y - 20 * s);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(view.x, view.y - 26 * s, 3 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Lamp post whose halo colour and strength follow the glow mutation. */
export function drawLamp(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  ctx.strokeStyle = '#2b2b3d';
  ctx.lineWidth = 4.4 * s;
  ctx.beginPath();
  ctx.moveTo(view.x, view.y);
  ctx.lineTo(view.x, view.y - 64 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(view.x, view.y - 64 * s);
  ctx.lineTo(view.x + 14 * s, view.y - 64 * s);
  ctx.stroke();
  const flicker = 0.8 + 0.2 * Math.sin(tick * 0.08 + object.phase);
  ctx.save();
  ctx.globalAlpha = (view.glow ? 0.5 : 0.18) * flicker;
  ctx.fillStyle = view.glow ? view.color : '#4cc9f0';
  ctx.beginPath();
  ctx.arc(view.x + 14 * s, view.y - 58 * s, view.glow ? 27 * s : 16 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Coloured lantern cap so a recolour reads even with the glow off.
  ctx.fillStyle = view.color;
  ctx.beginPath();
  ctx.moveTo(view.x + 4 * s, view.y - 64 * s);
  ctx.lineTo(view.x + 14 * s, view.y - 72 * s);
  ctx.lineTo(view.x + 24 * s, view.y - 64 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = view.glow ? '#fff6cf' : '#dff6ff';
  ctx.beginPath();
  ctx.arc(view.x + 14 * s, view.y - 58 * s, 8 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2b3d';
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  if (view.accessory === 1) {
    // Hanging flower basket.
    ctx.fillStyle = '#c65d3b';
    ctx.beginPath();
    ctx.moveTo(view.x - 12 * s, view.y - 48 * s);
    ctx.lineTo(view.x + 2 * s, view.y - 48 * s);
    ctx.lineTo(view.x - 2 * s, view.y - 38 * s);
    ctx.lineTo(view.x - 8 * s, view.y - 38 * s);
    ctx.fill();
    ctx.fillStyle = '#f72585';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(view.x + (-9 + i * 5) * s, view.y - 50 * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (view.accessory === 2) {
    // Second small lantern on the far side.
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.ellipse(view.x - 12 * s, view.y - 52 * s, 6 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2b2b3d';
    ctx.lineWidth = 1.4 * s;
    ctx.stroke();
  }
}

/** Face painter: three bold expressions so face differences read clearly. */
export function drawFace(ctx, x, y, r, face) {
  ctx.fillStyle = '#2b2b3d';
  ctx.beginPath();
  ctx.arc(x - r * 0.34, y - r * 0.12, r * 0.12, 0, Math.PI * 2);
  ctx.arc(x + r * 0.34, y - r * 0.12, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2b3d';
  ctx.lineWidth = Math.max(1.6, r * 0.1);
  ctx.beginPath();
  if (face === 1) {
    ctx.arc(x, y + r * 0.36, r * 0.22, 0, Math.PI * 2);
  } else if (face === 2) {
    ctx.moveTo(x - r * 0.32, y + r * 0.44);
    ctx.lineTo(x + r * 0.32, y + r * 0.44);
  } else {
    ctx.arc(x, y + r * 0.14, r * 0.36, 0.15 * Math.PI, 0.85 * Math.PI);
  }
  ctx.stroke();
  ctx.fillStyle = '#ff9e9e';
  ctx.beginPath();
  ctx.arc(x - r * 0.56, y + r * 0.2, r * 0.14, 0, Math.PI * 2);
  ctx.arc(x + r * 0.56, y + r * 0.2, r * 0.14, 0, Math.PI * 2);
  ctx.fill();
}

/** Little person with a swappable hat accessory, patterned shirt and a scarf. */
export function drawPerson(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  const bob = Math.sin(tick * 0.05 + object.phase) * 1.4;
  const y = view.y + bob * 0.3;
  ctx.fillStyle = '#2b2b3d';
  ctx.fillRect(view.x - 10 * s, y - 19 * s, 7 * s, 19 * s);
  ctx.fillRect(view.x + 3 * s, y - 19 * s, 7 * s, 19 * s);
  ctx.fillStyle = '#5b3a24';
  ctx.fillRect(view.x - 11 * s, y - 3 * s, 9 * s, 3.4 * s);
  ctx.fillRect(view.x + 2 * s, y - 3 * s, 9 * s, 3.4 * s);
  ctx.fillStyle = view.color;
  roundRect(ctx, view.x - 14 * s, y - 47 * s, 28 * s, 30 * s, 7 * s);
  ctx.fill();
  if (view.pattern === 1) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(view.x - 14 * s, y - 39 * s, 28 * s, 4 * s);
    ctx.fillRect(view.x - 14 * s, y - 29 * s, 28 * s, 4 * s);
  } else if (view.pattern === 2) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(view.x, y - 33 * s, 4.6 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Arms swing gently; the scarf tail hangs on the facing side.
  const dir = view.flip ? -1 : 1;
  ctx.strokeStyle = shade(view.color, -26);
  ctx.lineWidth = 4.4 * s;
  ctx.beginPath();
  ctx.moveTo(view.x - 13 * s, y - 42 * s);
  ctx.lineTo(view.x - 19 * s, y - 28 * s);
  ctx.moveTo(view.x + 13 * s, y - 42 * s);
  ctx.lineTo(view.x + 19 * s, y - 28 * s);
  ctx.stroke();
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  ctx.moveTo(view.x + dir * 10 * s, y - 46 * s);
  ctx.lineTo(view.x + dir * 20 * s, y - 27 * s);
  ctx.lineTo(view.x + dir * 9 * s, y - 26 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath();
  ctx.arc(view.x, y - 59 * s, 13 * s, 0, Math.PI * 2);
  ctx.fill();
  drawFace(ctx, view.x, y - 59 * s, 13 * s, view.face);
  ctx.fillStyle = shade(view.color, -44);
  if (view.accessory === 0) {
    // Flat cap with a brim.
    ctx.fillRect(view.x - 14 * s, y - 72 * s, 28 * s, 4.4 * s);
    ctx.fillRect(view.x - 8 * s, y - 79 * s, 16 * s, 7 * s);
  } else if (view.accessory === 1) {
    // Big hair bow.
    ctx.fillStyle = '#f72585';
    ctx.beginPath();
    ctx.moveTo(view.x + 8 * s, y - 70 * s);
    ctx.lineTo(view.x + 20 * s, y - 76 * s);
    ctx.lineTo(view.x + 20 * s, y - 64 * s);
    ctx.moveTo(view.x + 8 * s, y - 70 * s);
    ctx.lineTo(view.x - 2 * s, y - 76 * s);
    ctx.lineTo(view.x - 2 * s, y - 64 * s);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(view.x + 8 * s, y - 70 * s, 3.4 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Tall top hat.
    ctx.fillRect(view.x - 14 * s, y - 71 * s, 28 * s, 3.6 * s);
    ctx.fillRect(view.x - 8 * s, y - 87 * s, 16 * s, 16 * s);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(view.x - 8 * s, y - 76 * s, 16 * s, 3.4 * s);
  }
}

/** Round-bodied animal with spots, tail and a swappable collar accessory. */
export function drawAnimal(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  const dir = view.flip ? -1 : 1;
  const hop = Math.abs(Math.sin(tick * 0.04 + object.phase)) * 2.4;
  const y = view.y - hop;
  ctx.fillStyle = view.color;
  ctx.beginPath();
  ctx.ellipse(view.x, y - 16 * s, 22 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  if (view.pattern !== 0) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(view.x - 6 * s, y - 19 * s, 8 * s, 5.4 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(view.x + 9 * s, y - 12 * s, 6 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = shade(view.color, -32);
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(view.x - dir * 20 * s, y - 19 * s);
  ctx.quadraticCurveTo(view.x - dir * 32 * s, y - 32 * s, view.x - dir * 27 * s, y - 40 * s);
  ctx.stroke();
  ctx.fillStyle = view.color;
  ctx.beginPath();
  ctx.arc(view.x + dir * 19 * s, y - 27 * s, 11.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(view.x + dir * 12 * s, y - 36 * s);
  ctx.lineTo(view.x + dir * 15 * s, y - 45 * s);
  ctx.lineTo(view.x + dir * 20 * s, y - 36 * s);
  ctx.moveTo(view.x + dir * 22 * s, y - 36 * s);
  ctx.lineTo(view.x + dir * 27 * s, y - 44 * s);
  ctx.lineTo(view.x + dir * 28 * s, y - 35 * s);
  ctx.fill();
  drawFace(ctx, view.x + dir * 20 * s, y - 27 * s, 10 * s, view.face);
  ctx.fillStyle = '#2b2b3d';
  ctx.fillRect(view.x - 14 * s, y - 4 * s, 7 * s, 4.4 * s);
  ctx.fillRect(view.x + 7 * s, y - 4 * s, 7 * s, 4.4 * s);
  if (view.accessory === 0) {
    ctx.strokeStyle = '#e63946';
    ctx.lineWidth = 3.4 * s;
    ctx.beginPath();
    ctx.arc(view.x + dir * 15 * s, y - 20 * s, 8 * s, 0.3, Math.PI - 0.3);
    ctx.stroke();
  } else if (view.accessory === 1) {
    ctx.fillStyle = '#f72585';
    ctx.beginPath();
    ctx.moveTo(view.x + dir * 24 * s, y - 38 * s);
    ctx.lineTo(view.x + dir * 33 * s, y - 43 * s);
    ctx.lineTo(view.x + dir * 33 * s, y - 33 * s);
    ctx.moveTo(view.x + dir * 24 * s, y - 38 * s);
    ctx.lineTo(view.x + dir * 16 * s, y - 43 * s);
    ctx.lineTo(view.x + dir * 16 * s, y - 33 * s);
    ctx.fill();
  } else {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(view.x + dir * 15 * s, y - 12 * s, 4.4 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b2b3d';
    ctx.beginPath();
    ctx.arc(view.x + dir * 15 * s, y - 12 * s, 1.6 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Standalone sign post: big board, word text and a direction arrow. */
export function drawSign(ctx, object, view) {
  const s = object.scale * view.scale;
  ctx.fillStyle = '#5b3a24';
  ctx.fillRect(view.x - 3 * s, view.y - 46 * s, 6 * s, 46 * s);
  ctx.fillRect(view.x - 12 * s, view.y - 4 * s, 24 * s, 4 * s);
  drawSignBoard(ctx, view.x, view.y - 54 * s, view.sign, 15 * s, shade(view.color, -24));
  // Direction arrow under the board: four bold pointings.
  const angles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  ctx.save();
  ctx.translate(view.x, view.y - 30 * s);
  ctx.rotate(angles[view.direction % 4]);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(-13 * s, -3.4 * s);
  ctx.lineTo(5 * s, -3.4 * s);
  ctx.lineTo(5 * s, -8 * s);
  ctx.lineTo(14 * s, 0);
  ctx.lineTo(5 * s, 8 * s);
  ctx.lineTo(5 * s, 3.4 * s);
  ctx.lineTo(-13 * s, 3.4 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (view.glow) {
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(view.x, view.y - 54 * s, 30 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Clock tower with a big readable face; direction turns the hands. */
export function drawClock(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  drawIsoBox(ctx, view.x, view.y, 54 * s, 104 * s, view.color, shade(view.color, -38), shade(view.color, 26));
  ctx.fillStyle = shade(view.color, -62);
  ctx.beginPath();
  ctx.moveTo(view.x - 32 * s, view.y - 104 * s);
  ctx.lineTo(view.x, view.y - 128 * s);
  ctx.lineTo(view.x + 32 * s, view.y - 104 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(view.x, view.y - 130 * s, 4 * s, 0, Math.PI * 2);
  ctx.fill();
  const cy = view.y - 80 * s;
  ctx.fillStyle = '#fff8e6';
  ctx.beginPath();
  ctx.arc(view.x, cy, 19 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2b3d';
  ctx.lineWidth = 3 * s;
  ctx.stroke();
  ctx.fillStyle = '#2b2b3d';
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(view.x + Math.sin(a) * 14.5 * s, cy - Math.cos(a) * 14.5 * s, i % 3 === 0 ? 2 * s : 1.2 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  const minute = (tick * 0.004 + object.phase * 0.01 + view.direction * (Math.PI / 2)) % (Math.PI * 2);
  const hour = minute / 12 + 1.1 + view.direction * 0.4;
  ctx.strokeStyle = '#2b2b3d';
  ctx.lineWidth = 3.2 * s;
  ctx.beginPath();
  ctx.moveTo(view.x, cy);
  ctx.lineTo(view.x + Math.sin(hour) * 10 * s, cy - Math.cos(hour) * 10 * s);
  ctx.stroke();
  ctx.strokeStyle = '#e63946';
  ctx.lineWidth = 2.2 * s;
  ctx.beginPath();
  ctx.moveTo(view.x, cy);
  ctx.lineTo(view.x + Math.sin(minute) * 15 * s, cy - Math.cos(minute) * 15 * s);
  ctx.stroke();
  ctx.fillStyle = '#2b2b3d';
  ctx.beginPath();
  ctx.arc(view.x, cy, 2.6 * s, 0, Math.PI * 2);
  ctx.fill();
  drawWindows(ctx, view.x, view.y - 26 * s, 54 * s, 40 * s, view.pattern, view.lit, '#ffe9a3');
  ctx.fillStyle = '#3a2a20';
  ctx.fillRect(view.x - 7 * s, view.y - 20 * s, 14 * s, 20 * s);
  drawSignBoard(ctx, view.x, view.y - 52 * s, view.sign, 11 * s);
}

/** Fountain with animated arcs, droplets and a shimmering reflection. */
export function drawFountain(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  ctx.fillStyle = '#9db2ce';
  ctx.beginPath();
  ctx.ellipse(view.x, view.y - 8 * s, 42 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = view.color;
  ctx.beginPath();
  ctx.ellipse(view.x, view.y - 11 * s, 34 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Reflection shimmer: bright dashes lean one way or the other.
  ctx.strokeStyle = view.reflect ? '#ffffff' : '#aee9ff';
  ctx.lineWidth = 2.2 * s;
  for (let i = 0; i < 3; i += 1) {
    const lean = view.reflect ? 8 : -8;
    ctx.beginPath();
    ctx.moveTo(view.x + (-18 + i * 16) * s, view.y - (8 + i) * s);
    ctx.lineTo(view.x + (-10 + i * 16 + lean) * s, view.y - (8 + i) * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#7d93b2';
  ctx.fillRect(view.x - 5.5 * s, view.y - 46 * s, 11 * s, 38 * s);
  ctx.beginPath();
  ctx.ellipse(view.x, view.y - 46 * s, 16 * s, 5.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#aee9ff';
  ctx.lineWidth = 2.6 * s;
  for (let i = -1; i <= 1; i += 1) {
    const wobble = Math.sin(tick * 0.09 + i + object.phase) * 2.4;
    ctx.beginPath();
    ctx.moveTo(view.x, view.y - 48 * s);
    ctx.quadraticCurveTo(view.x + i * 22 * s, view.y - 66 * s + wobble, view.x + i * 33 * s, view.y - 13 * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i += 1) {
    const dy = ((tick * 0.7 + i * 9 + object.phase) % 34) * s;
    ctx.beginPath();
    ctx.arc(view.x + (i - 2) * 12 * s, view.y - 54 * s + dy, 2.2 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (view.glow) {
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#4cc9f0';
    ctx.beginPath();
    ctx.ellipse(view.x, view.y - 11 * s, 38 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Sail boat bobbing on tick waves, with a water reflection under the hull. */
export function drawBoat(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  const dir = view.flip ? -1 : 1;
  const bob = Math.sin(tick * 0.03 + object.phase) * 2.6;
  const y = view.y + bob;
  // Reflection: wavy dashes below the hull, leaning with the reflect flag.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = '#dff6ff';
  ctx.lineWidth = 2.4 * s;
  for (let i = 0; i < 3; i += 1) {
    const lean = view.reflect ? 10 : -10;
    ctx.beginPath();
    ctx.moveTo(view.x - 26 * s + i * 6 * s, y + (8 + i * 5) * s);
    ctx.lineTo(view.x + 18 * s + lean * s, y + (8 + i * 5) * s);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.moveTo(view.x - 42 * s, y - 14 * s);
  ctx.lineTo(view.x + 42 * s, y - 14 * s);
  ctx.lineTo(view.x + 28 * s, y + 3 * s);
  ctx.lineTo(view.x - 28 * s, y + 3 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = view.color;
  ctx.fillRect(view.x - 42 * s, y - 18 * s, 84 * s, 5 * s);
  ctx.strokeStyle = '#5b3a24';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(view.x, y - 14 * s);
  ctx.lineTo(view.x, y - 72 * s);
  ctx.stroke();
  ctx.fillStyle = view.color;
  ctx.beginPath();
  ctx.moveTo(view.x, y - 72 * s);
  ctx.lineTo(view.x, y - 19 * s);
  ctx.lineTo(view.x + dir * 34 * s, y - 19 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(view.x, y - 66 * s);
  ctx.lineTo(view.x, y - 21 * s);
  ctx.lineTo(view.x - dir * 21 * s, y - 21 * s);
  ctx.closePath();
  ctx.fill();
  // Pennant points by direction: four bold angles at the masthead.
  const flagAngle = view.direction * (Math.PI / 2);
  ctx.save();
  ctx.translate(view.x, y - 72 * s);
  ctx.rotate(flagAngle * 0.35);
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(dir * 15 * s, 4 * s);
  ctx.lineTo(0, 8 * s);
  ctx.fill();
  ctx.restore();
}

/** Steam cart with turning wheels, lit windows and tick smoke puffs. */
export function drawVehicle(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  const dir = view.flip ? -1 : 1;
  drawIsoBox(ctx, view.x, view.y - 14 * s, 92 * s, 42 * s, view.color, shade(view.color, -38), shade(view.color, 26));
  drawWindows(ctx, view.x - 6 * s, view.y - 14 * s, 70 * s, 42 * s, view.pattern, view.lit, '#ffe9a3');
  ctx.fillStyle = '#2b2b3d';
  for (const wx of [-28, 0, 28]) {
    ctx.beginPath();
    ctx.arc(view.x + wx * s, view.y - 8 * s, 9.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8 * s;
    const a = tick * 0.05 + wx;
    ctx.beginPath();
    ctx.moveTo(view.x + wx * s, view.y - 8 * s);
    ctx.lineTo(view.x + (wx + Math.cos(a) * 6.5) * s, view.y + (-8 + Math.sin(a) * 6.5) * s);
    ctx.stroke();
  }
  // Chimney sits at the front or the back by direction; smoke drifts with it.
  const chimneyX = view.x + (view.direction % 2 === 0 ? dir : -dir) * 32 * s;
  ctx.fillStyle = '#3a2a20';
  ctx.fillRect(chimneyX - 5 * s, view.y - 76 * s, 10 * s, 20 * s);
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 3; i += 1) {
    const rise = ((tick * 0.5 + i * 14 + object.phase) % 40) * s;
    ctx.beginPath();
    ctx.arc(chimneyX + rise * 0.3 * (view.direction % 2 === 0 ? dir : -dir), view.y - 80 * s - rise, (5 + rise * 0.13) * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Headlamp glow at the facing end.
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(view.x + dir * 48 * s, view.y - 34 * s, 11 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff6cf';
  ctx.beginPath();
  ctx.arc(view.x + dir * 48 * s, view.y - 34 * s, 4.6 * s, 0, Math.PI * 2);
  ctx.fill();
  // Puddle reflection streaks under the wheels.
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.strokeStyle = '#dff6ff';
  ctx.lineWidth = 2 * s;
  const lean = view.reflect ? 9 : -9;
  ctx.beginPath();
  ctx.moveTo(view.x - 30 * s, view.y + 6 * s);
  ctx.lineTo(view.x + 26 * s + lean * s, view.y + 6 * s);
  ctx.stroke();
  ctx.restore();
}

/** Aquarium tank: glass glare, big fish, coral and rising bubbles. */
export function drawTank(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  ctx.save();
  ctx.globalAlpha = view.glow ? 0.5 : 0.32;
  ctx.fillStyle = view.glow ? '#7bf1a8' : '#aee9ff';
  ctx.fillRect(view.x - 46 * s, view.y - 78 * s, 92 * s, 78 * s);
  ctx.restore();
  ctx.strokeStyle = '#dff6ff';
  ctx.lineWidth = 3.2 * s;
  ctx.strokeRect(view.x - 46 * s, view.y - 78 * s, 92 * s, 78 * s);
  // Glass glare diagonal flips side with the reflection mutation.
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  const gx = view.reflect ? view.x + 8 * s : view.x - 34 * s;
  ctx.moveTo(gx, view.y - 78 * s);
  ctx.lineTo(gx + 16 * s, view.y - 78 * s);
  ctx.lineTo(gx - 8 * s, view.y);
  ctx.lineTo(gx - 24 * s, view.y);
  ctx.fill();
  ctx.restore();
  for (let i = 0; i < 3; i += 1) {
    const fx = view.x + Math.sin(tick * 0.02 + i * 2 + object.phase) * 27 * s;
    const fy = view.y - (24 + i * 18) * s + Math.cos(tick * 0.03 + i) * 2.6 * s;
    const dir = Math.cos(tick * 0.02 + i * 2 + object.phase) >= 0 ? 1 : -1;
    ctx.fillStyle = view.color;
    ctx.beginPath();
    ctx.ellipse(fx, fy, 11.5 * s, 6.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx - dir * 10 * s, fy);
    ctx.lineTo(fx - dir * 17 * s, fy - 5.5 * s);
    ctx.lineTo(fx - dir * 17 * s, fy + 5.5 * s);
    ctx.fill();
    ctx.fillStyle = '#2b2b3d';
    ctx.beginPath();
    ctx.arc(fx + dir * 6 * s, fy - 1.4 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ff8fa3';
  ctx.beginPath();
  ctx.moveTo(view.x - 36 * s, view.y);
  ctx.lineTo(view.x - 28 * s, view.y - 16 * s);
  ctx.lineTo(view.x - 19 * s, view.y);
  ctx.lineTo(view.x + 24 * s, view.y - 12 * s);
  ctx.lineTo(view.x + 36 * s, view.y);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i += 1) {
    const by = view.y - (((tick * 0.6 + i * 13 + object.phase) % 64) * s);
    ctx.beginPath();
    ctx.arc(view.x + (i - 2) * 17 * s, by, 2.4 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Library shelf with three rows of big colourful books and a lit row. */
export function drawShelf(ctx, object, view) {
  const s = object.scale * view.scale;
  drawIsoBox(ctx, view.x, view.y, 80 * s, 98 * s, view.color, shade(view.color, -36), shade(view.color, 24));
  const bookColors = ['#e63946', '#ffd166', '#2a9d8f', '#4361ee', '#f72585', '#06d6a0'];
  for (let row = 0; row < 3; row += 1) {
    for (let i = 0; i < 7; i += 1) {
      const index = row * 7 + i;
      const glowing = index < view.lit;
      ctx.fillStyle = glowing ? '#ffd166' : bookColors[(i + row * 2 + (view.pattern === 2 ? 1 : 0)) % bookColors.length];
      const lean = view.pattern === 1 && i === 6 ? 4 * s : 0;
      ctx.fillRect(view.x - 33 * s + i * 9.6 * s + lean, view.y - 88 * s + row * 29 * s, 7.4 * s, 21 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(view.x - 33 * s + i * 9.6 * s + lean, view.y - 84 * s + row * 29 * s, 7.4 * s, 2.4 * s);
    }
    ctx.fillStyle = '#5b3a24';
    ctx.fillRect(view.x - 36 * s, view.y - 66 * s + row * 29 * s, 72 * s, 4 * s);
  }
  drawSignBoard(ctx, view.x, view.y - 106 * s, view.sign, 12 * s);
}

/** Ferris wheel turning on ticks; glow lights the rim, direction spins it. */
export function drawRide(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  const cy = view.y - 70 * s;
  ctx.strokeStyle = '#5b3a24';
  ctx.lineWidth = 4.4 * s;
  ctx.beginPath();
  ctx.moveTo(view.x - 27 * s, view.y);
  ctx.lineTo(view.x, cy);
  ctx.lineTo(view.x + 27 * s, view.y);
  ctx.stroke();
  const spinDir = view.direction % 2 === 0 ? 1 : -1;
  const spin = tick * 0.008 * spinDir + object.phase * 0.01;
  ctx.strokeStyle = view.color;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.arc(view.x, cy, 46 * s, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i += 1) {
    const a = spin + (i * Math.PI) / 3;
    const gx = view.x + Math.cos(a) * 46 * s;
    const gy = cy + Math.sin(a) * 46 * s;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.moveTo(view.x, cy);
    ctx.lineTo(gx, gy);
    ctx.stroke();
    ctx.fillStyle = ['#ef476f', '#ffd166', '#06d6a0', '#4cc9f0', '#f78c6b', '#c77dff'][i];
    roundRect(ctx, gx - 8 * s, gy - 2 * s, 16 * s, 12 * s, 4 * s);
    ctx.fill();
  }
  if (view.glow) {
    ctx.save();
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 12; i += 1) {
      const a = spin * 0.4 + (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(view.x + Math.cos(a) * 46 * s, cy + Math.sin(a) * 46 * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.fillStyle = '#fff6cf';
  ctx.beginPath();
  ctx.arc(view.x, cy, 6.5 * s, 0, Math.PI * 2);
  ctx.fill();
}

/** Observatory dome with a telescope tube aimed by the direction mutation. */
export function drawTelescope(ctx, object, view) {
  const s = object.scale * view.scale;
  drawIsoBox(ctx, view.x, view.y, 76 * s, 52 * s, view.color, shade(view.color, -36), shade(view.color, 24));
  ctx.fillStyle = '#dfe7f5';
  ctx.beginPath();
  ctx.arc(view.x, view.y - 52 * s, 33 * s, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#8fa3c4';
  ctx.lineWidth = 2.6 * s;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(view.x - 33 * s, view.y - 52 * s);
  ctx.lineTo(view.x + 33 * s, view.y - 52 * s);
  ctx.stroke();
  const angles = [-0.35, -0.75, -1.15, -1.55];
  const dir = view.flip ? -1 : 1;
  ctx.save();
  ctx.translate(view.x, view.y - 62 * s);
  ctx.rotate(dir * angles[view.direction % 4]);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, -6.5 * s, 46 * s, 13 * s);
  ctx.fillStyle = '#2b2b3d';
  ctx.fillRect(41 * s, -8.4 * s, 8 * s, 16.8 * s);
  ctx.fillStyle = '#4cc9f0';
  ctx.fillRect(46 * s, -5 * s, 3 * s, 10 * s);
  ctx.restore();
  drawWindows(ctx, view.x, view.y, 76 * s, 52 * s, view.pattern, view.lit, '#ffe9a3');
}

/** Potted plant with layered leaves and a countable flower crop. */
export function drawPlant(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  const sway = Math.sin(tick * 0.03 + object.phase) * 1.8;
  ctx.fillStyle = '#c65d3b';
  ctx.beginPath();
  ctx.moveTo(view.x - 14 * s, view.y - 16 * s);
  ctx.lineTo(view.x + 14 * s, view.y - 16 * s);
  ctx.lineTo(view.x + 10 * s, view.y);
  ctx.lineTo(view.x - 10 * s, view.y);
  ctx.fill();
  ctx.fillStyle = '#a34a2e';
  ctx.fillRect(view.x - 15 * s, view.y - 19 * s, 30 * s, 4 * s);
  ctx.strokeStyle = shade(view.color, -16);
  ctx.lineWidth = 3.4 * s;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(view.x, view.y - 16 * s);
    ctx.quadraticCurveTo(view.x + (i * 9 + sway) * s, view.y - 35 * s, view.x + (i * 13 + sway) * s, view.y - (40 - Math.abs(i) * 4) * s);
    ctx.stroke();
    // Big leaf blade at each stem tip, painted in the plant colour.
    ctx.fillStyle = shade(view.color, i % 2 === 0 ? 8 : -8);
    ctx.beginPath();
    ctx.ellipse(view.x + (i * 13 + sway) * s, view.y - (42 - Math.abs(i) * 4) * s, 7 * s, 4 * s, i * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < view.count; i += 1) {
    const fx = view.x + (-16 + i * 6.5 + sway) * s;
    const fy = view.y - (38 + (i % 3) * 5) * s;
    ctx.fillStyle = view.color;
    ctx.beginPath();
    ctx.arc(fx, fy, 4.6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(fx, fy, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Wooden crate with a countable fruit pile, sometimes a balloon tied on top. */
export function drawCrate(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  drawIsoBox(ctx, view.x, view.y, 46 * s, 32 * s, view.color, shade(view.color, -34), shade(view.color, 26));
  ctx.strokeStyle = 'rgba(43,43,61,0.55)';
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.moveTo(view.x - 23 * s, view.y - 32 * s);
  ctx.lineTo(view.x + 23 * s, view.y);
  ctx.moveTo(view.x + 23 * s, view.y - 32 * s);
  ctx.lineTo(view.x - 23 * s, view.y);
  ctx.stroke();
  ctx.fillStyle = '#fff8e6';
  ctx.fillRect(view.x - 23 * s, view.y - 19 * s, 46 * s, 5.5 * s);
  const fruit = ['#ef476f', '#ffd166', '#06d6a0', '#f78c6b', '#c77dff', '#4cc9f0', '#ffffff'];
  for (let i = 0; i < view.count; i += 1) {
    ctx.fillStyle = fruit[(i + object.variant) % fruit.length];
    ctx.beginPath();
    ctx.arc(view.x - 16 * s + i * 5.6 * s, view.y - 37 * s - (i % 2) * 4 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (object.variant === 3) {
    const sway = Math.sin(tick * 0.04 + object.phase) * 2.4;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(view.x + 16 * s, view.y - 32 * s);
    ctx.quadraticCurveTo(view.x + (19 + sway) * s, view.y - 50 * s, view.x + (16 + sway) * s, view.y - 60 * s);
    ctx.stroke();
    ctx.fillStyle = view.color;
    ctx.beginPath();
    ctx.ellipse(view.x + (16 + sway) * s, view.y - 71 * s, 9 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Pennant banner string with a countable flag row waving on ticks. */
export function drawBanner(ctx, object, view, tick) {
  const s = object.scale * view.scale;
  ctx.strokeStyle = '#5b3a24';
  ctx.lineWidth = 3.4 * s;
  ctx.beginPath();
  ctx.moveTo(view.x - 48 * s, view.y);
  ctx.lineTo(view.x - 48 * s, view.y - 64 * s);
  ctx.moveTo(view.x + 48 * s, view.y);
  ctx.lineTo(view.x + 48 * s, view.y - 64 * s);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8 * s;
  ctx.beginPath();
  ctx.moveTo(view.x - 48 * s, view.y - 64 * s);
  ctx.quadraticCurveTo(view.x, view.y - 53 * s, view.x + 48 * s, view.y - 64 * s);
  ctx.stroke();
  const flagColors = ['#ef476f', '#ffd166', '#06d6a0', '#4cc9f0', '#f78c6b', '#c77dff'];
  const n = Math.max(3, view.count);
  for (let i = 0; i < n; i += 1) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const fx = view.x - 42 * s + t * 84 * s;
    const fy = view.y - 62 * s + Math.sin(t * Math.PI) * 9 * s + Math.sin(tick * 0.05 + i + object.phase) * 1.4 * s;
    ctx.fillStyle = view.pattern === 2 ? view.color : view.pattern === 1 ? (i % 2 === 0 ? view.color : '#ffffff') : (i % 2 === 0 ? view.color : flagColors[(i + object.variant) % 6]);
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + 13 * s, fy);
    ctx.lineTo(fx + 6.5 * s, fy + 13 * s);
    ctx.closePath();
    ctx.fill();
  }
}

/** Resolve how one object looks on a panel (delegates to mutations.js). */
export function viewFor(object, diff, side) {
  return applyMutation(object, diff, side);
}

/** Dispatch to the painter for an object kind. */
export function drawObject(ctx, object, view, tick) {
  if (view.hidden) return;
  if (view.shadow) drawSoftShadow(ctx, view.x, view.y + 3, 58 * object.scale * view.scale, view.shadowLong);
  const painters = {
    building: drawBuilding, stall: drawStall, tree: drawTree, lamp: drawLamp,
    person: drawPerson, animal: drawAnimal, sign: drawSign, clock: drawClock,
    fountain: drawFountain, boat: drawBoat, vehicle: drawVehicle, tank: drawTank,
    shelf: drawShelf, ride: drawRide, telescope: drawTelescope, plant: drawPlant,
    crate: drawCrate, banner: drawBanner,
  };
  (painters[object.kind] || drawCrate)(ctx, object, view, tick);
}

/** Gold ring marker over a found difference, with a tick pulse and check badge. */
export function drawFoundRing(ctx, x, y, r, tick, fresh) {
  const pulse = fresh ? 1 + 0.1 * Math.sin(tick * 0.3) : 1;
  const radius = r * 0.78 * pulse;
  ctx.save();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 6;
  ctx.shadowColor = '#ffb703';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(x, y - 16, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y - 16, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#06d6a0';
  ctx.beginPath();
  ctx.arc(x + radius * 0.72, y - 16 - radius * 0.72, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(x + radius * 0.72 - 4.4, y - 16 - radius * 0.72);
  ctx.lineTo(x + radius * 0.72 - 1.2, y - 16 - radius * 0.72 + 3.4);
  ctx.lineTo(x + radius * 0.72 + 4.8, y - 16 - radius * 0.72 - 3.6);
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
  drawSkyAndWeather(ctx, theme, tick);
  drawHillsAndSkyline(ctx, theme);
  drawPlazaGround(ctx, theme, tick);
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
  drawForegroundFrame(ctx, theme);
  drawGrainAndVignette(ctx);
  if (marks) {
    if (marks.pulseQuadrant >= 0 && tick <= marks.pulseUntilTick) {
      const qx = (marks.pulseQuadrant % 2) * (PANEL_W / 2);
      const qy = Math.floor(marks.pulseQuadrant / 2) * (PANEL_H / 2);
      ctx.save();
      ctx.globalAlpha = 0.22 + 0.08 * Math.sin(tick * 0.2);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(qx, qy, PANEL_W / 2, PANEL_H / 2);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 5.5;
      ctx.strokeRect(qx + 4, qy + 4, PANEL_W / 2 - 8, PANEL_H / 2 - 8);
      ctx.restore();
    }
    for (const diff of scene.diffs) {
      if (marks.found[diff.id]) drawFoundRing(ctx, diff.x, diff.y, diff.r, tick, marks.freshId === diff.id);
      if (marks.revealId === diff.id && tick <= marks.revealUntilTick) {
        ctx.save();
        ctx.strokeStyle = '#4cc9f0';
        ctx.lineWidth = 4;
        ctx.setLineDash([9, 7]);
        ctx.beginPath();
        ctx.arc(diff.x, diff.y - 16, diff.r * 0.84, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (marks.missMark && tick - marks.missMark.tick < 40) {
      ctx.save();
      ctx.strokeStyle = '#ef476f';
      ctx.lineWidth = 5;
      const { x, y } = marks.missMark;
      ctx.beginPath();
      ctx.moveTo(x - 11, y - 11);
      ctx.lineTo(x + 11, y + 11);
      ctx.moveTo(x + 11, y - 11);
      ctx.lineTo(x - 11, y + 11);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * Render a panel once into an offscreen canvas at panel resolution.
 * The Sync Lens crops from this exact bitmap, so the magnified view is
 * pixel-aligned with the panel beneath it — same tick, same marks.
 */
export function renderPanelCanvas(scene, side, tick, marks) {
  const canvas = document.createElement('canvas');
  canvas.width = PANEL_W;
  canvas.height = PANEL_H;
  const off = canvas.getContext('2d');
  drawPanel(off, scene, side, tick, marks);
  return canvas;
}

/**
 * Sync Lens: a circular 3x magnifier over a panel point, kept inside the
 * panel. The lens bitmap is cropped from a fresh panel render, so clocks,
 * signs and found rings stay crisp and aligned at 3x.
 */
export function drawSyncLens(ctx, scene, side, tick, rawX, rawY, marks) {
  const radius = 96;
  const lensX = Math.max(radius + 4, Math.min(PANEL_W - radius - 4, rawX));
  const lensY = Math.max(radius + 4, Math.min(PANEL_H - radius - 4, rawY));
  const bitmap = renderPanelCanvas(scene, side, tick, marks);
  const crop = (radius * 2) / 3;
  ctx.save();
  ctx.beginPath();
  ctx.arc(lensX, lensY, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(bitmap, lensX - crop / 2, lensY - crop / 2, crop, crop, lensX - radius, lensY - radius, radius * 2, radius * 2);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 5;
  ctx.shadowColor = '#ffb703';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(lensX, lensY, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(lensX, lensY, radius - 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  const labelY = lensY - radius - 24 < 4 ? lensY + radius + 4 : lensY - radius - 24;
  roundRect(ctx, lensX - 32, labelY, 64, 20, 7);
  ctx.fill();
  ctx.fillStyle = '#2b2b3d';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('3x LENS', lensX, labelY + 11);
  // Crosshair at the exact magnified point.
  ctx.strokeStyle = 'rgba(239,71,111,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lensX - 12, lensY);
  ctx.lineTo(lensX + 12, lensY);
  ctx.moveTo(lensX, lensY - 12);
  ctx.lineTo(lensX, lensY + 12);
  ctx.stroke();
  ctx.restore();
}

/** Sparkle burst particles for a fresh find, in panel coordinates. */
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p.age / 38);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x + p.vx * p.age, p.y + p.vy * p.age + p.age * p.age * 0.07, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x + p.vx * p.age, p.y + p.vy * p.age + p.age * p.age * 0.07, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Frame a panel with a chunky border and a bold corner label. */
export function drawPanelFrame(ctx, x, y, w, h, label) {
  ctx.save();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 6;
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 16);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x + 2, y + 2, w - 4, h - 4, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, x + 14, y - 18, 104, 28, 9);
  ctx.fill();
  ctx.fillStyle = '#2b2b3d';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 66, y - 3);
  ctx.restore();
}
