// The Hunt Journal of Doppel Dioramas II: campaign totals, the achievement
// shelf and a field guide to all sixteen sneaky mutations. Painted by
// screens.js through drawJournal so hunters can study what to look for.
import { MUTATION_KINDS } from './mutations.js';
import { SCENES, sneakyFor, totalDifferences, totalStars } from './scenes.js';
import { ACHIEVEMENTS } from './state.js';
import { roundRect, verticalGradient } from './draw.js';
import { campaignStars, clearedWorldCount } from './worldmap.js';

/** Journal headline numbers: stars, worlds, differences and achievements. */
export function journalTotals(game) {
  return {
    stars: campaignStars(game),
    starsTotal: totalStars(),
    cleared: clearedWorldCount(game),
    worlds: SCENES.length,
    differences: totalDifferences(),
    achievements: game.progress.achievements.length,
    achievementsTotal: ACHIEVEMENTS.length,
    sneakyFiveCleared: SCENES.filter((scene, i) => sneakyFor(i) === 5 && (game.progress.stars[i] || 0) > 0).length,
  };
}

/** One achievement shelf card: trophy when earned, dimmed when still hiding. */
export function drawAchievementCard(ctx, game, achievement, x, y, w, h, ui) {
  const earned = game.progress.achievements.includes(achievement.id);
  ctx.save();
  ctx.fillStyle = earned ? '#3d4370' : '#232336';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = earned ? '#ffd166' : '#3a3f5e';
  ctx.lineWidth = earned ? 2.6 : 1.6;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = `900 16px ${ui.font}`;
  ctx.fillStyle = earned ? '#ffd166' : '#8a8fa8';
  ctx.fillText(`${earned ? '🏆' : '☆'} ${achievement.name}`, x + 12, y + 26);
  ctx.font = `12.5px ${ui.font}`;
  ctx.fillStyle = earned ? '#ffffff' : '#8a8fa8';
  ctx.fillText(achievement.blurb, x + 12, y + 48);
  ctx.restore();
}

/** One field-guide row: mutation name plus what to watch for. */
export function drawMutationGuideRow(ctx, kind, x, y, w, ui) {
  ctx.save();
  ctx.fillStyle = '#2e3357';
  roundRect(ctx, x, y, w, 30, 8);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.font = `900 13.5px ${ui.font}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText(kind.name.toUpperCase(), x + 10, y + 20);
  ctx.font = `12.5px ${ui.font}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(kind.blurb, x + 150, y + 20);
  ctx.restore();
}

/** The full Journal screen: totals, achievement shelf, mutation field guide. */
export function drawJournal(ctx, game, ui) {
  ctx.fillStyle = verticalGradient(ctx, 0, ui.viewH, '#141428', '#232946');
  ctx.fillRect(0, 0, ui.viewW, ui.viewH);
  ui.confetti(ctx, game.tick, 18);
  const totals = journalTotals(game);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 48px ${ui.font}`;
  ctx.fillText('HUNT JOURNAL', ui.viewW / 2, 58);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 17px ${ui.font}`;
  ctx.fillText(
    `★ ${totals.stars}/${totals.starsTotal} · ${totals.cleared}/${totals.worlds} worlds cleared · ${totals.differences} differences · 🏆 ${totals.achievements}/${totals.achievementsTotal}`,
    ui.viewW / 2, 88,
  );
  ctx.restore();
  ACHIEVEMENTS.forEach((achievement, i) => {
    const x = 32 + (i % 4) * 304;
    const y = 108 + Math.floor(i / 4) * 76;
    drawAchievementCard(ctx, game, achievement, x, y, 290, 62, ui);
  });
  ctx.save();
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 22px ${ui.font}`;
  ctx.textAlign = 'left';
  ctx.fillText('FIELD GUIDE — THE 16 SNEAKY MUTATIONS', 32, 292);
  ctx.restore();
  MUTATION_KINDS.forEach((kind, i) => {
    const x = 32 + (i % 2) * 612;
    const y = 306 + Math.floor(i / 2) * 38;
    drawMutationGuideRow(ctx, kind, x, y, 600, ui);
  });
  const buttons = [];
  buttons.push({ ...ui.button(ctx, 330, 632, 300, 56, 'WORLD MAP', '18 worlds & Sneaky meters', false), action: 'map' });
  buttons.push({ ...ui.button(ctx, 650, 632, 300, 56, 'BACK', '', true), action: 'cover' });
  ctx.save();
  ctx.fillStyle = '#cfd3ff';
  ctx.font = `14px ${ui.font}`;
  ctx.textAlign = 'center';
  ctx.fillText('Study the sixteen tricks, then flicker-compare: anything that jumps is one of them.', ui.viewW / 2, 726);
  ctx.restore();
  return buttons;
}
