// Pointer and keyboard input for Doppel Dioramas.
// Screen points convert to panel coordinates here so rules stay in state.js.
import { FLICKER_PANEL, PANEL_LEFT, PANEL_RIGHT } from './screens.js';

/** Convert a canvas point to panel coordinates for a panel rect, or null outside. */
export function toPanelPoint(rect, px, py) {
  if (px < rect.x || px > rect.x + rect.w || py < rect.y || py > rect.y + rect.h) return null;
  return {
    x: ((px - rect.x) / rect.w) * 560,
    y: ((py - rect.y) / rect.h) * 440,
  };
}

/** Which panel (if any) a canvas point lands on, honouring flicker mode. */
export function panelPointAt(game, px, py) {
  if (game.flicker) return toPanelPoint(FLICKER_PANEL, px, py);
  return toPanelPoint(PANEL_LEFT, px, py) || toPanelPoint(PANEL_RIGHT, px, py);
}

/** The button under a canvas point, or null. */
export function buttonAt(buttons, px, py) {
  for (const button of buttons) {
    if (px >= button.x && px <= button.x + button.w && py >= button.y && py <= button.y + button.h) return button;
  }
  return null;
}

/** Scale a pointer event into the fixed 1280x800 view. */
export function eventPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const clientX = event.touches && event.touches[0] ? event.touches[0].clientX : event.clientX;
  const clientY = event.touches && event.touches[0] ? event.touches[0].clientY : event.clientY;
  return {
    x: ((clientX - rect.left) / rect.width) * 1280,
    y: ((clientY - rect.top) / rect.height) * 800,
  };
}

/** Move the twin keyboard cursor, clamped inside the panel. */
export function moveCursor(game, dx, dy) {
  game.cursor.x = Math.max(8, Math.min(552, game.cursor.x + dx));
  game.cursor.y = Math.max(8, Math.min(432, game.cursor.y + dy));
  game.keyboardCursor = true;
}
