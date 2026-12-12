// The 12 rooms. Tools arrive one at a time so each room teaches one idea:
// keys and gates first, then swap pads, phase charges, crumbling tiles,
// and finally every tool at once in the biggest twin maze.
export const ROOMS = [
  { name: "First Sync", cols: 9, rows: 7, seed: 1101, tools: [] },
  { name: "Wall Is a Tool", cols: 11, rows: 7, seed: 2202, tools: [] },
  { name: "Gold Key", cols: 11, rows: 9, seed: 3303, tools: ["key"] },
  { name: "Two Gates", cols: 13, rows: 9, seed: 4404, tools: ["key"] },
  { name: "Swap Meet", cols: 13, rows: 9, seed: 5505, tools: ["swap"] },
  { name: "Phase Shift", cols: 13, rows: 11, seed: 6606, tools: ["phase"] },
  { name: "Cracked Floor", cols: 15, rows: 11, seed: 7707, tools: ["crumble"] },
  { name: "Key and Crack", cols: 15, rows: 11, seed: 8808, tools: ["key", "crumble"] },
  { name: "Swap and Phase", cols: 15, rows: 11, seed: 9909, tools: ["swap", "phase"] },
  { name: "The Long Desync", cols: 17, rows: 11, seed: 10110, tools: ["key", "swap"] },
  { name: "Collapse Course", cols: 17, rows: 13, seed: 11111, tools: ["crumble", "phase"] },
  { name: "Sync or Sink", cols: 19, rows: 13, seed: 12112, tools: ["key", "swap", "phase", "crumble"] },
];

export const TOOL_LABELS = {
  key: "KEY OPENS GATE",
  swap: "VIOLET PAD SWAPS",
  phase: "SPACE = PHASE WALL",
  crumble: "CRACKS COLLAPSE IN 3",
};
