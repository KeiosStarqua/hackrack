import type { Cmd, RackParams } from "./parameters.ts";
import { num } from "./parameters.ts";

type Pt = [number, number];
interface Glyph { w: number; loops: Pt[][]; }

const S = 7.1;
const H0 = 27;

// Heavy angular polygon capitals, drawn in mm at the nominal 27 mm cap height.
// Each glyph is 240 mm wide text divided into 9 letter widths + 8 gaps.
const GLYPHS: Record<string, Glyph> = {
  H: { w: 24, loops: [[
    [0,2.5],[2.5,0],[S,0],[S,9.95],[16.9,9.95],[16.9,0],[21.5,0],[24,2.5],
    [24,24.5],[21.5,27],[16.9,27],[16.9,17.05],[S,17.05],[S,27],[2.5,27],[0,24.5],
  ]] },
  A: { w: 25, loops: [[
    [0,2.4],[2.4,0],[6.7,0],[9.0,8.8],[15.9,8.8],[18.3,0],[22.6,0],[25,2.4],
    [17.4,24.6],[15.0,27],[10.0,27],[7.6,24.6],
  ], [
    [9.8,14.8],[12.1,22.5],[12.9,22.5],[15.2,14.8],
  ]] },
  C: { w: 23.5, loops: [[
    [2.6,27],[21.0,27],[23.5,24.5],[23.5,22.2],[20.2,20.6],[9.6,20.6],
    [6.4,17.4],[6.4,9.6],[9.6,6.4],[20.2,6.4],[23.5,4.8],[23.5,2.5],
    [21.0,0],[2.6,0],[0,2.6],[0,24.4],
  ]] },
  K: { w: 24.5, loops: [[
    [0,2.4],[2.4,0],[S,0],[S,9.0],[17.0,0],[22.1,0],[24.5,2.4],[13.2,13.5],
    [24.5,24.6],[22.1,27],[16.9,27],[S,18.2],[S,27],[2.4,27],[0,24.6],
  ]] },
  T: { w: 23.5, loops: [[
    [2.5,27],[21.0,27],[23.5,24.5],[23.5,22.2],[21.0,20.6],[14.95,20.6],
    [14.95,0],[8.55,0],[8.55,20.6],[2.5,20.6],[0,22.2],[0,24.5],
  ]] },
  O: { w: 24.5, loops: [[
    [4,0],[20.5,0],[24.5,4],[24.5,23],[20.5,27],[4,27],[0,23],[0,4],
  ], [
    [8.9,6.4],[15.6,6.4],[18.1,8.9],[18.1,18.1],[15.6,20.6],
    [8.9,20.6],[6.4,18.1],[6.4,8.9],
  ]] },
  N: { w: 24, loops: [[
    [0,2.5],[2.5,0],[S,0],[S,15],[16.9,0],[21.5,0],[24,2.5],[24,24.5],
    [21.5,27],[16.9,27],[16.9,12],[S,27],[2.5,27],[0,24.5],
  ]] },
};

function fmt(v: number): string {
  const s = Number(v.toFixed(6)).toString();
  return s === "-0" ? "0" : s;
}

// Stage 04 — custom heavy angular HACKATHON polygon typography.
export function headerCommands(p: RackParams): Cmd[] {
  const text = String(p.header_text);
  const W = num(p, "rack_width") - 80;
  const H = num(p, "text_height");
  const T = num(p, "frame_thickness");
  const E = num(p, "text_extrusion");
  const bottomY = num(p, "rack_height") / 2 - 11 - H;
  const GAP = num(p, "text_letter_spacing");

  const cmds: Cmd[] = [
    { command: "parameters.add", params: { name: "header_text_width", expression: "rack_width - 80", unit: "mm" } },
    { command: "parameters.add", params: { name: "header_text_top_margin", expression: "11 mm", unit: "mm" } },
    { command: "parameters.add", params: { name: "header_text_bottom_y", expression: "rack_height/2 - header_text_top_margin - text_height", unit: "mm" } },
    { command: "parameters.add", params: { name: "header_text_chamfer", expression: "text_extrusion * 0.20", unit: "mm" } },
    { command: "sketch.create", params: { plane: "XY", offset: "frame_thickness", name: "HeaderTextSketch" } },
  ];

  const glyphWidths = Array.from(text).map((ch) => {
    const g = GLYPHS[ch];
    if (!g) throw new Error(`header glyph not defined: ${ch}`);
    return g.w;
  });
  const totalW = glyphWidths.reduce((a, b) => a + b, 0) + Math.max(0, glyphWidths.length - 1) * GAP;
  let cursor = 0;
  const xScale = W / totalW;
  const topZ = T + E;
  const picks: number[][] = [];

  Array.from(text).forEach((ch) => {
    const g = GLYPHS[ch];
    for (const loop of g.loops) {
      const xExprs: string[] = [];
      const yExprs: string[] = [];
      const xPlain: number[] = [];
      const yPlain: number[] = [];
      for (const [lx, ly] of loop) {
        const designX = -totalW / 2 + cursor + lx;
        const xf = designX / totalW;
        const yf = ly / H0;
        xExprs.push(xf === 0 ? "0" : `header_text_width * (${fmt(xf)})`);
        yExprs.push(`header_text_bottom_y + text_height * (${fmt(yf)})`);
        xPlain.push(designX * xScale);
        yPlain.push(bottomY + ly * (H / H0));
      }
      cmds.push({
        command: "sketch.line",
        params: {
          points: xExprs.map((x, i) => [x, yExprs[i]]),
          closed: true,
        },
      });
      for (let i = 0; i < loop.length; i++) {
        const j = (i + 1) % loop.length;
        picks.push([(xPlain[i] + xPlain[j]) / 2, (yPlain[i] + yPlain[j]) / 2, topZ]);
      }
    }
    cursor += g.w + GAP;
  });

  cmds.push(
    { command: "sketch.solve", params: {} },
    { command: "sketch.finish", params: {} },
    {
      command: "solid.extrude",
      params: {
        distance: "text_extrusion",
        operation: "new",
        name: "HeaderTextExtrusion",
        body_name: "HeaderText",
      },
    },
  );

  // Disconnected glyphs extrude as separate bodies; join them into one compound.
  const tools = Array.from({ length: Math.max(0, text.length - 1) }, (_, i) => `HeaderText (${i + 2})`);
  if (tools.length) {
    cmds.push({
      command: "solid.combine",
      params: {
        target: "HeaderText",
        tools,
        operation: "join",
        touching: "one_body",
        name: "JoinHeaderLetters",
      },
    });
  }

  // True front chamfer on every top perimeter edge, both outer contours and counters.
  cmds.push({
    command: "solid.chamfer",
    params: {
      body: "HeaderText",
      edges: picks,
      distance: "header_text_chamfer",
      name: "HeaderFrontChamfer",
    },
  });

  return cmds;
}
