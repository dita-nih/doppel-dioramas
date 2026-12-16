// The Postal Route screen of Postcard Twins: twenty postcard nodes on a
// winding mail trail, each card showing its stars, collected stamp, lock
// state, Sneaky meter, difference count and challenge target. Painted by
// screens.js through drawMap; buttons returned here feed the input router.
import { SCENES, challengeFor, sneakyDots, totalStamps } from './scenes.js';
import { roundRect, verticalGradient } from './draw.js';

/** A postcard is locked until the previous one is cleared. */
export function isWorldLocked(game, sceneIndex) {
  return sceneIndex > game.progress.unlocked;
}

/** Campaign stars banked so far. */
export function campaignStars(game) {
  return game.progress.stars.reduce((sum, s) => sum + s, 0);
}

/** Postcards cleared so far (each banks one stamp). */
export function clearedWorldCount(game) {
  return game.progress.stars.filter((s) => s > 0).length;
}

/** Stamps collected so far: one per cleared postcard. */
export function collectedStamps(game) {
  return clearedWorldCount(game);
}

/** One route node card: mini sky, name, stars, stamp, sneaky, challenge. */
export function drawWorldNode(ctx, game, scene, index, x, y, w, h, ui) {
  const locked = isWorldLocked(game, index);
  const stars = game.progress.stars[index] || 0;
  const challenge = challengeFor(index);
  ctx.save();
  ctx.fillStyle = locked ? '#232743' : '#fff8e7';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = locked ? '#3d4370' : scene.accents[0];
  ctx.lineWidth = 2.6;
  ctx.stroke();
  // Mini sky strip.
  ctx.save();
  roundRect(ctx, x + 6, y + 6, w - 12, 30, 8);
  ctx.clip();
  ctx.fillStyle = verticalGradient(ctx, y + 6, y + 36, scene.sky[0], scene.sky[1]);
  ctx.fillRect(x + 6, y + 6, w - 12, 30);
  ctx.fillStyle = scene.accents[0];
  ctx.beginPath();
  ctx.arc(x + w / 2, y + 26, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = locked ? '#8a90b8' : '#26304a';
  ctx.font = `900 13.5px ${ui.font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(locked ? '🔒 ' + scene.name : scene.name, x + w / 2, y + 48);
  ctx.font = `bold 11px ${ui.font}`;
  ctx.fillText(`${scene.diffs} diffs · ${sneakyDots(index)}`, x + w / 2, y + 64);
  ctx.fillText(`Challenge ${challenge.seconds}s @ 90%`, x + w / 2, y + 79);
  // Stars.
  ctx.font = `16px ${ui.font}`;
  ctx.fillStyle = '#ffb703';
  ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), x + w / 2 - 14, y + 97);
  // Stamp badge once cleared.
  if (stars > 0) {
    ctx.save();
    ctx.translate(x + w - 34, y + 88);
    ctx.rotate(0.14);
    ctx.fillStyle = '#fffdf5';
    ctx.fillRect(0, 0, 24, 28);
    ctx.fillStyle = scene.accents[0];
    ctx.fillRect(3, 3, 18, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 11px ${ui.font}`;
    ctx.fillText(scene.name.charAt(0), 12, 12);
    ctx.restore();
  }
  ctx.restore();
  return locked ? null : { x, y, w, h, action: 'level', value: index };
}

/** The full Postal Route screen: 20 nodes in two winding rows. */
export function drawWorldMap(ctx, game, ui) {
  const buttons = [];
  ctx.fillStyle = verticalGradient(ctx, 0, ui.viewH, '#1d2440', '#2b3a67');
  ctx.fillRect(0, 0, ui.viewW, ui.viewH);
  ui.confetti(ctx, game.tick, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 40px ${ui.font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('POSTAL ROUTE', ui.viewW / 2, 44);
  ctx.font = `bold 16px ${ui.font}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`★ ${campaignStars(game)} / 60 stars · ✉ ${collectedStamps(game)} / ${totalStamps()} stamps collected`, ui.viewW / 2, 78);
  // Winding dashed trail behind the nodes.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,209,102,0.5)';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(70, 150);
  ctx.bezierCurveTo(420, 110, 860, 210, 1210, 160);
  ctx.bezierCurveTo(860, 300, 420, 380, 70, 430);
  ctx.bezierCurveTo(420, 480, 860, 570, 1210, 520);
  ctx.stroke();
  ctx.restore();
  const cols = 5;
  const cardW = 228;
  const cardH = 108;
  SCENES.forEach((scene, index) => {
    const row = Math.floor(index / cols);
    const colInRow = index % cols;
    const col = row % 2 === 0 ? colInRow : cols - 1 - colInRow;
    const x = 34 + col * (cardW + 16);
    const y = 104 + row * (cardH + 34) + (col % 2) * 10;
    const button = drawWorldNode(ctx, game, scene, index, x, y, cardW, cardH, ui);
    if (button) buttons.push(button);
  });
  const back = ui.button(ctx, 24, 716, 180, 56, '← Cover', null, false);
  buttons.push({ ...back, action: 'cover' });
  const journal = ui.button(ctx, 1076, 716, 180, 56, 'Journal', null, false);
  buttons.push({ ...journal, action: 'journal' });
  return buttons;
}
