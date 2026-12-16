// The Postcard Journal of Postcard Twins: route totals, the stamp album,
// the achievement shelf and a field guide to all twenty giant mutations.
// Painted by screens.js through drawJournal so hunters can study what to
// look for before the next postcard.
import { MUTATION_KINDS } from './mutations.js';
import { SCENES, totalDifferences, totalStamps, totalStars } from './scenes.js';
import { ACHIEVEMENTS } from './state.js';
import { roundRect, verticalGradient } from './draw.js';
import { campaignStars, clearedWorldCount, collectedStamps } from './worldmap.js';

/** Journal totals: stars, stamps, cleared postcards and achievements. */
export function journalTotals(game) {
  return {
    stars: campaignStars(game),
    maxStars: totalStars(),
    cleared: clearedWorldCount(game),
    scenes: SCENES.length,
    stamps: collectedStamps(game),
    maxStamps: totalStamps(),
    differences: totalDifferences(),
    achievements: game.progress.achievements.length,
    maxAchievements: ACHIEVEMENTS.length,
    mutations: MUTATION_KINDS.length,
  };
}

/** One achievement card, lit when earned. */
export function drawAchievementCard(ctx, game, achievement, x, y, w, h, ui) {
  const earned = game.progress.achievements.includes(achievement.id);
  ctx.save();
  ctx.fillStyle = earned ? '#ffd166' : '#232743';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = earned ? '#ffffff' : '#3d4370';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = earned ? '#26304a' : '#8a90b8';
  ctx.font = `900 14px ${ui.font}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${earned ? '★' : '☆'} ${achievement.name}`, x + 10, y + 16);
  ctx.font = `11.5px ${ui.font}`;
  ctx.fillText(achievement.blurb, x + 10, y + 34);
  ctx.restore();
}

/** One field-guide row: mutation name plus what to hunt for. */
export function drawMutationGuideRow(ctx, kind, x, y, w, ui) {
  ctx.save();
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, x, y, w, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#26304a';
  ctx.font = `900 13px ${ui.font}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(kind.name, x + 10, y + 12.5);
  ctx.font = `11.5px ${ui.font}`;
  ctx.fillStyle = '#5b6478';
  ctx.fillText(kind.blurb, x + 150, y + 12.5);
  ctx.restore();
}

/** The full Journal screen: totals, stamp album, achievements, field guide. */
export function drawJournal(ctx, game, ui) {
  const buttons = [];
  const totals = journalTotals(game);
  ctx.fillStyle = verticalGradient(ctx, 0, ui.viewH, '#1d2440', '#2b3a67');
  ctx.fillRect(0, 0, ui.viewW, ui.viewH);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 38px ${ui.font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('POSTCARD JOURNAL', ui.viewW / 2, 40);
  ctx.font = `bold 15.5px ${ui.font}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`★ ${totals.stars}/${totals.maxStars} · ✉ ${totals.stamps}/${totals.maxStamps} stamps · ${totals.cleared}/${totals.scenes} postcards · ${totals.differences} differences · 🏆 ${totals.achievements}/${totals.maxAchievements}`, ui.viewW / 2, 72);
  // Stamp album strip: one mini stamp per postcard, grey until collected.
  SCENES.forEach((scene, i) => {
    const x = 40 + i * 60;
    const got = (game.progress.stars[i] || 0) > 0;
    ctx.save();
    ctx.translate(x, 92);
    ctx.fillStyle = got ? '#fffdf5' : '#2a3050';
    ctx.fillRect(0, 0, 46, 54);
    ctx.fillStyle = got ? scene.accents[0] : '#3d4370';
    ctx.fillRect(5, 5, 36, 32);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 18px ${ui.font}`;
    ctx.textAlign = 'center';
    ctx.fillText(got ? scene.name.charAt(0) : '?', 23, 22);
    ctx.font = `900 9px ${ui.font}`;
    ctx.fillStyle = got ? '#26304a' : '#8a90b8';
    ctx.fillText(got ? '25¢' : '—', 23, 46);
    ctx.restore();
  });
  // Achievements: two columns of five.
  ACHIEVEMENTS.forEach((achievement, i) => {
    const x = 34 + Math.floor(i / 5) * 316;
    const y = 162 + (i % 5) * 52;
    drawAchievementCard(ctx, game, achievement, x, y, 300, 44, ui);
  });
  // Field guide: twenty mutations in two columns of ten.
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 20px ${ui.font}`;
  ctx.textAlign = 'left';
  ctx.fillText('FIELD GUIDE — 20 GIANT MUTATIONS', 34, 446);
  MUTATION_KINDS.forEach((kind, i) => {
    const x = 34 + Math.floor(i / 10) * 620;
    const y = 464 + (i % 10) * 27;
    drawMutationGuideRow(ctx, kind, x, y, 596, ui);
  });
  const back = ui.button(ctx, 24, 716, 180, 56, '← Cover', null, false);
  buttons.push({ ...back, action: 'cover' });
  const map = ui.button(ctx, 1076, 716, 180, 56, 'Postal Route', null, false);
  buttons.push({ ...map, action: 'map' });
  return buttons;
}
