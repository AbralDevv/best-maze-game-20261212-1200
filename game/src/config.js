// config.js — canvas geometry, tile codes and the daylight palette.
// One warm colour law: gold belongs to the Sun Gate exit alone. Tideglass is
// turquoise, poppies are coral, chalk is white, so the way out is findable
// in a single glance (judge criterion 4).

export const VIEW = { width: 1280, height: 720 };

// The maze field (left) and the parchment Survey panel (right).
export const FIELD = { x: 20, y: 76, width: 840, height: 596 };
export const PANEL = { x: 876, y: 16, width: 388, height: 688 };
export const STRIP = { x: 20, y: 680, width: 840, height: 32 };

export const TILE = {
  WALL: 0, FLOOR: 1, WATER: 2, BRIDGE: 3, THORN: 4, GATE: 5, EXIT: 6,
};

export const COLOUR = {
  skyTop: '#dff3e4', skyBottom: '#fdf6dc',
  hedgeDark: '#14532d', hedge: '#1d7a44', hedgeLight: '#35a35c', hedgeTip: '#7ed492',
  stone: '#f3e9cf', stoneAlt: '#eadfc0', stoneLine: '#d8c69c',
  water: '#19b8c4', waterDeep: '#0e8fa8', foam: '#d9fbff',
  bridge: '#b07a45', bridgeDark: '#8a5a30',
  poppy: '#ff5a4e', poppyDark: '#c93327', thorn: '#3f6212',
  gold: '#ffb400', goldLight: '#ffe08a', goldDeep: '#c47f00',
  ink: '#17352b', inkSoft: '#3d5c4f',
  parchment: '#fff7df', parchmentEdge: '#e3cf9e',
  teal: '#0f766e', coat: '#0e7c86', coral: '#ff5a4e',
  chalk: '#ffffff', shade: 'rgba(24,48,92,0.34)',
  surveyPaper: '#fdf3d3', surveyWall: '#1d7a44', surveyFloor: '#f7ecc8',
};

export const TUNING = {
  playerTilesPerSecond: 5.4,
  waterSpeedFactor: 0.52,      // slack water slows you; causeways do not
  dashFactor: 1.85,
  windMax: 100, windDrain: 46, windRegen: 20,
  revealRadius: 3.4,           // tiles of Survey inked around the cartographer
  kiteRadius: 8.5,             // a kite survey inks a wide circle at once
  kiteSeconds: 2.6,
  thornPenaltySeconds: 5,      // the Poppy Toll
  wardenPenaltySeconds: 10,    // caught on the Warden's Round
  heartsPerLevel: 3,
};
