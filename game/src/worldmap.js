// The World Map screen of Doppel Dioramas II: eighteen world nodes in a
// winding campaign trail, each card showing its stars, lock state, Sneaky
// meter, difference count and challenge target. Painted by screens.js
// through drawWorldMap; hit rects return with the buttons it draws.
import { SCENES, challengeFor, sneakyDots, sneakyFor, totalDifferences, totalStars } from './scenes.js';
import { roundRect, verticalGradient } from './draw.js';

/** Is this world still locked behind campaign progress? */
export function isWorldLocked(game, sceneIndex) {
  return sceneIndex > game.progress.unlocked;
}

/** Stars earned across the whole campaign so far. */
export function campaignStars(game) {
  return game.progress.stars.reduce((sum, stars) => sum + (stars || 0), 0);
}

/** Worlds fully cleared (at least one star) so far. */
export function clearedWorldCount(game) {
  return game.progress.stars.filter((stars) => stars > 0).length;
}

/** One world node card: number, name, tag, stars or lock, Sneaky meter. */
export function drawWorldNode(ctx, game, scene, index, x, y, w, h, ui) {
  const locked = isWorldLocked(game, index);
  const selected = index === game.sceneIndex;
  const stars = game.progress.stars[index] || 0;
  ctx.save();
  ctx.fillStyle = locked ? '#232336' : selected ? '#3d4370' : '#2e3357';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = selected ? '#ffd166' : locked ? '#3a3f5e' : '#565d8f';
  ctx.lineWidth = selected ? 3.6 : 1.8;
  ctx.stroke();
  // Accent ribbon in the world's own palette.
  ctx.fillStyle = scene.accents[0];
  roundRect(ctx, x, y, w, 10, 5);
  ctx.fill();
  ctx.fillStyle = locked ? '#8a8fa8' : '#ffffff';
  ctx.textAlign = 'left';
  ctx.font = `900 17px ${ui.font}`;
  ctx.fillText(`${index + 1}. ${scene.name}`, x + 12, y + 32);
  ctx.font = `12.5px ${ui.font}`;
  ctx.globalAlpha = 0.9;
  ctx.fillText(scene.tag, x + 12, y + 52);
  ctx.fillText(`${scene.diffs} differences · challenge ${challengeFor(index).seconds}s @ 90%`, x + 12, y + 70);
  ctx.globalAlpha = 1;
  ctx.font = `900 13px ${ui.font}`;
  ctx.fillStyle = sneakyFor(index) >= 4 ? '#ef476f' : '#ffd166';
  ctx.fillText(`SNEAKY ${sneakyDots(index)}`, x + 12, y + 92);
  ctx.font = `21px ${ui.font}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText(locked ? '🔒 LOCKED' : `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`, x + 12, y + 122);
  if (!locked && game.progress.best[index]) {
    ctx.font = `12.5px ${ui.font}`;
    ctx.fillStyle = '#cfd3ff';
    ctx.textAlign = 'right';
    ctx.fillText(`Best ${game.progress.best[index]}`, x + w - 12, y + 122);
  }
  ctx.restore();
  return locked ? null : { x, y, w, h, action: 'level', value: index };
}

/** The full World Map: header totals, eighteen nodes, journal and back. */
export function drawWorldMap(ctx, game, ui) {
  ctx.fillStyle = verticalGradient(ctx, 0, ui.viewH, '#141428', '#232946');
  ctx.fillRect(0, 0, ui.viewW, ui.viewH);
  ui.confetti(ctx, game.tick, 22);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 50px ${ui.font}`;
  ctx.fillText('WORLD MAP', ui.viewW / 2, 62);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 19px ${ui.font}`;
  ctx.fillText(
    `Campaign stars: ${campaignStars(game)} / ${totalStars()} · ${clearedWorldCount(game)} of 18 worlds cleared · ${totalDifferences()} differences to hunt`,
    ui.viewW / 2, 94,
  );
  ctx.restore();
  const buttons = [];
  SCENES.forEach((scene, i) => {
    const x = 32 + (i % 6) * 204;
    const y = 118 + Math.floor(i / 6) * 168;
    const button = drawWorldNode(ctx, game, scene, i, x, y, 190, 150, ui);
    if (button) buttons.push(button);
  });
  buttons.push({ ...ui.button(ctx, 330, 642, 300, 56, 'HUNT JOURNAL', 'Achievements & mutation guide', false), action: 'journal' });
  buttons.push({ ...ui.button(ctx, 650, 642, 300, 56, 'BACK', '', true), action: 'cover' });
  ctx.save();
  ctx.fillStyle = '#cfd3ff';
  ctx.font = `14px ${ui.font}`;
  ctx.textAlign = 'center';
  ctx.fillText('Clear a world to unlock the next. Three stars need a clean, fast hunt — or beat the challenge target.', ui.viewW / 2, 736);
  ctx.restore();
  return buttons;
}
