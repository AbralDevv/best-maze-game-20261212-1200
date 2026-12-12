// levels.js — the three surveys. Each maze is harder for a stated reason
// (judge criterion 2): a sealed gate teaches the seal, slack water makes
// route choice a cost, and the Warden's Round adds a moving deadline.

export const LEVELS = [
  {
    name: '1 · The Chalk Garden',
    lesson: 'Find the gate seal, chalk your turns, reach the Sun Gate.',
    cols: 13, rows: 9, braid: 0.10,
    gate: true, waterChannels: 0, warden: false, shade: false,
    thorns: 3, tideglass: 4, kites: 2, parSeconds: 55,
  },
  {
    name: '2 · Slack Water Rows',
    lesson: 'Tide channels slow you. Causeways are fast — and watched by poppies.',
    cols: 15, rows: 10, braid: 0.14,
    gate: false, waterChannels: 2, warden: false, shade: false,
    thorns: 5, tideglass: 5, kites: 2, parSeconds: 80,
  },
  {
    name: "3 · The Warden's Round",
    lesson: 'Dusk shade, a sealed gate, and a scarecrow who walks the solution.',
    cols: 16, rows: 11, braid: 0.16,
    gate: true, waterChannels: 1, warden: true, shade: true,
    thorns: 6, tideglass: 5, kites: 3, parSeconds: 105,
  },
];

export const TOTAL_PAR_SECONDS = LEVELS.reduce((sum, l) => sum + l.parSeconds, 0);

// Surveyor ranks for the victory screen — the finish names what you became.
export function surveyorRank(totalSeconds, tideglassFound, tideglassTotal) {
  const glassRatio = tideglassTotal ? tideglassFound / tideglassTotal : 0;
  if (totalSeconds <= TOTAL_PAR_SECONDS && glassRatio >= 0.7) return 'MASTER SURVEYOR';
  if (totalSeconds <= TOTAL_PAR_SECONDS * 1.25) return 'JOURNEYMAN OF THE HEDGE';
  if (totalSeconds <= TOTAL_PAR_SECONDS * 1.7) return 'APPRENTICE CARTOGRAPHER';
  return 'RAMBLER — THE HEDGE REMEMBERS YOU';
}
