import type { Cmd, RackParams } from "./parameters.ts";
import { layout, num } from "./parameters.ts";

type Expr = number | string;

class Group {
  first = true;
  constructor(public readonly commands: Cmd[], public readonly name: string) {}

  private op() {
    const first = this.first;
    this.first = false;
    return first
      ? { operation: "new" as const, body_name: this.name }
      : { operation: "join" as const, targets: [this.name] };
  }

  box(name: string, length: Expr, width: Expr, height: Expr, center: Expr[]) {
    this.commands.push({
      command: "solid.box",
      params: { length, width, height, center, ...this.op(), name },
    });
  }

  cyl(name: string, diameter: Expr, height: Expr, base: Expr[]) {
    this.commands.push({
      command: "solid.cylinder",
      params: { diameter, height, base, ...this.op(), name },
    });
  }
}

// Stage 08 — real raised blue decoration: side inserts, PCB traces, terminals,
// panel border, elongated hexagonal rail centerpieces and rail traces.
export function decorationCommands(p: RackParams): Cmd[] {
  const L = layout(p);
  const T = L.T;
  const W = L.W;
  const traceW = num(p, "circuit_trace_width");
  const traceH = num(p, "circuit_trace_height");
  const nodeD = num(p, "circuit_terminal_diameter");
  const accentH = num(p, "accent_height");
  const zTrace = `frame_thickness + circuit_trace_height/2`;
  const zAccent = `frame_thickness + accent_height/2`;
  const baseZTrace = `frame_thickness`;
  const cmds: Cmd[] = [];
  const extraGroups: string[] = [];

  // ---- Angular blue side inserts (left is the seed body "Decor") ----
  const side = new Group(cmds, "Decor");
  const xMainL = -W / 2 + 7;
  const xStepL = -W / 2 + 10;
  side.box("SideAccentLeftMain", 5, 80, "accent_height", [xMainL, 5, zAccent]);
  side.box("SideAccentLeftUpper", 12, 10, "accent_height", [xStepL, 40, zAccent]);
  side.box("SideAccentLeftLower", 12, 10, "accent_height", [xStepL, -30, zAccent]);

  const sideR = new Group(cmds, "DecorSideRight");
  extraGroups.push(sideR.name);
  const xMainR = W / 2 - 7;
  const xStepR = W / 2 - 10;
  sideR.box("SideAccentRightMain", 5, 80, "accent_height", [xMainR, 5, zAccent]);
  sideR.box("SideAccentRightUpper", 12, 10, "accent_height", [xStepR, 40, zAccent]);
  sideR.box("SideAccentRightLower", 12, 10, "accent_height", [xStepR, -30, zAccent]);

  // ---- Header PCB traces, mirrored left/right ----
  const headerBottom = L.H / 2 - num(p, "header_height");
  const yBase = headerBottom + 9.5;
  const yTop = headerBottom + 15.5;
  for (const [sgn, tag] of [[-1, "Left"], [1, "Right"]] as const) {
    const g = new Group(cmds, `DecorHeaderTrace${tag}`);
    extraGroups.push(g.name);
    const xEnd = sgn * 128;
    const xInner = sgn * 72;
    g.box(`HeaderTrace${tag}Horizontal`, 56, traceW, "circuit_trace_height",
      [sgn * 100, yBase, zTrace]);
    g.box(`HeaderTrace${tag}OuterRiser`, traceW, 6, "circuit_trace_height",
      [xEnd, (yBase + yTop) / 2, zTrace]);
    g.box(`HeaderTrace${tag}InnerRiser`, traceW, 6, "circuit_trace_height",
      [xInner, (yBase + yTop) / 2, zTrace]);
    g.cyl(`HeaderTrace${tag}NodeOuter`, "circuit_terminal_diameter", "circuit_trace_height", [xEnd, yTop, baseZTrace]);
    g.cyl(`HeaderTrace${tag}NodeInner`, "circuit_terminal_diameter", "circuit_trace_height", [xInner, yTop, baseZTrace]);
    g.cyl(`HeaderTrace${tag}NodeCentre`, "circuit_terminal_diameter", "circuit_trace_height", [sgn * 100, yBase, baseZTrace]);
  }

  // ---- Pillar / central band PCB branches, mirrored ----
  const xV = -W / 2 + L.side - 6;   // -146
  const xNode = -W / 2 + L.side + 6; // -134
  const yV0 = L.bandBottom + 6;
  const yV1 = L.bandTop - 10;
  const branchYs = [L.panelCenterY - 15, L.panelCenterY + 15];
  for (const [sgn, tag] of [[-1, "Left"], [1, "Right"]] as const) {
    const g = new Group(cmds, `DecorPillarTrace${tag}`);
    extraGroups.push(g.name);
    const xv = sgn * Math.abs(xV);
    const xn = sgn * Math.abs(xNode);
    g.box(`PillarTrace${tag}Vertical`, traceW, yV1 - yV0, "circuit_trace_height",
      [xv, (yV0 + yV1) / 2, zTrace]);
    for (const [idx, by] of branchYs.entries()) {
      g.box(`PillarTrace${tag}Branch${idx + 1}`, Math.abs(xn - xv), traceW, "circuit_trace_height",
        [(xv + xn) / 2, by, zTrace]);
      g.cyl(`PillarTrace${tag}Node${idx + 1}`, "circuit_terminal_diameter", "circuit_trace_height",
        [xn, by, baseZTrace]);
    }
  }

  // ---- Panel border trace with corner terminals ----
  const pBorder = new Group(cmds, "DecorPanelBorder");
  extraGroups.push(pBorder.name);
  const xEdge = num(p, "panel_width") / 2 + 3;
  const yBot = L.bandBottom + 5;
  const yTopBorder = L.bandTop - 4;
  pBorder.box("PanelBorderBottom", 2 * xEdge, traceW, "circuit_trace_height", [0, yBot, zTrace]);
  for (const [sgn, tag] of [[-1, "Left"], [1, "Right"]] as const) {
    pBorder.box(`PanelBorderVertical${tag}`, traceW, yTopBorder - yBot, "circuit_trace_height",
      [sgn * xEdge, (yBot + yTopBorder) / 2, zTrace]);
  }
  pBorder.box("PanelBorderTop", 2 * xEdge, traceW, "circuit_trace_height", [0, yTopBorder, zTrace]);
  for (const [sgn, tag] of [[-1, "Left"], [1, "Right"]] as const) {
    pBorder.cyl(`PanelBorderNodeBottom${tag}`, "circuit_terminal_diameter", "circuit_trace_height",
      [sgn * xEdge, yBot, baseZTrace]);
    pBorder.cyl(`PanelBorderNodeTop${tag}`, "circuit_terminal_diameter", "circuit_trace_height",
      [sgn * xEdge, yTopBorder, baseZTrace]);
  }

  // ---- Elongated hexagonal blue centerpieces on each rail ----
  const halfHex = 35;
  const halfHexH = 3.5;
  for (const [idx, ry] of L.railYs.entries()) {
    const group = `DecorRailHex${idx + 1}`;
    extraGroups.push(group);
    cmds.push({
      command: "solid.box",
      params: {
        length: 2 * halfHex,
        width: 2 * halfHexH,
        height: "accent_height",
        center: [0, ry, zAccent],
        operation: "new",
        name: `RailHex${idx + 1}Box`,
        body_name: group,
      },
    });
    const z = T + accentH / 2;
    cmds.push({
      command: "solid.chamfer",
      params: {
        edges: [
          [-halfHex, ry - halfHexH, z],
          [halfHex, ry - halfHexH, z],
          [-halfHex, ry + halfHexH, z],
          [halfHex, ry + halfHexH, z],
        ],
        distance: 3,
        body: group,
        name: `RailHex${idx + 1}Chamfer`,
      },
    });
  }

  // ---- Slim blue rail circuit strips with end terminals ----
  for (const [idx, ry] of L.railYs.entries()) {
    for (const [sgn, tag] of [[-1, "L"], [1, "R"]] as const) {
      const group = `DecorRailTrace${idx + 1}${tag}`;
      extraGroups.push(group);
      const g = new Group(cmds, group);
      const xIn = sgn * 42;
      const xOut = sgn * 118;
      g.box(`RailTrace${idx + 1}${tag}Line`, 76, traceW, "circuit_trace_height",
        [sgn * 80, ry, zTrace]);
      g.cyl(`RailTrace${idx + 1}${tag}NodeOuter`, "circuit_terminal_diameter", "circuit_trace_height",
        [xOut, ry, baseZTrace]);
      g.cyl(`RailTrace${idx + 1}${tag}NodeInner`, "circuit_terminal_diameter", "circuit_trace_height",
        [xIn, ry, baseZTrace]);
    }
  }

  // Merge all blue decorative islands into one identifiable multicolor body.
  cmds.push({
    command: "solid.combine",
    params: {
      target: "Decor",
      tools: extraGroups,
      operation: "join",
      touching: "one_body",
      name: "CombineDecorations",
    },
  });
  return cmds;
}
