/* Same film, recomposed. Only anchors, sizes and travel differ per format. */
const wide = {
  w: 1920, h: 1080,
  head: { x: 120, y: 402, size: 128, note: 40 },
  hero: { x: 1385, y: 560, s: 2.75, close: 6.2 },
  wallAt: [1395, 560], wallScale: 1.0,
  scrim: "linear-gradient(90deg, #f4f4f2 38%, rgba(244,244,242,.86) 48%, rgba(244,244,242,0) 64%)",
  near: { x: 1370, y: 540, s: 2.85, scrim: "linear-gradient(90deg, #f4f4f2 38%, rgba(244,244,242,0) 47%)" },
  card: { x: 1052, y: 550, w: 620, h: 560, s: 1.75, dy: -10 },
  panel: { x: 1412, y: 260, w: 400, h: 560, row: 72, gap: 14, rows: 5, font: 25, from: [260, 0] },
  editor: { font: 17.5, line: 48, pad: 26, tab: 66, top: 52 },
  bar: { x: 742, y: 744, w: 620, h: 76, btn: 118, font: 25, lift: 170 },
  enter: [1700, 1010], cursor: 56, hop: 90,
  mark: { x: 960, y: 370, u: 13 },
  word: { y: 570, size: 156, note: 40 },
};
const tall: typeof wide = {
  w: 1080, h: 1350,
  head: { x: 72, y: 66, size: 142, note: 42 },
  hero: { x: 540, y: 850, s: 2.95, close: 6.6 },
  wallAt: [540, 880], wallScale: 1.0,
  scrim: "linear-gradient(180deg, #f4f4f2 30%, rgba(244,244,242,.85) 38%, rgba(244,244,242,0) 52%)",
  near: { x: 540, y: 890, s: 2.6, scrim: "linear-gradient(180deg, #f4f4f2 32%, rgba(244,244,242,0) 41%)" },
  card: { x: 540, y: 640, w: 936, h: 490, s: 1.95, dy: -2 },
  panel: { x: 72, y: 920, w: 936, h: 358, row: 78, gap: 12, rows: 4, font: 30, from: [0, 260] },
  editor: { font: 25, line: 38, pad: 34, tab: 60, top: 16 },
  bar: { x: 72, y: 799, w: 936, h: 84, btn: 146, font: 30, lift: -40 },
  enter: [980, 1330], cursor: 66, hop: 120,
  mark: { x: 540, y: 470, u: 15 },
  word: { y: 700, size: 170, note: 44 },
};
export type Layout = typeof wide;
export const layouts: Record<string, Layout> = { wide, tall };
