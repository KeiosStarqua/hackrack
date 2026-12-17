// Stage 10 — modular manufacturing configuration.
// The full assembly is 320 x 290 mm and exceeds a 256 x 256 mm bed.
// This module emits the split, alignment-pin drill and pin-body commands.
import type { Cmd, RackParams } from "./parameters.ts";
import { layout, num } from "./parameters.ts";

export interface ModularPlan {
  bed: [number, number];
  frameCuts: { x: number; y: number };
  frameQuadrants: { name: string; x0: number; x1: number; y0: number; y1: number }[];
  decorCutX: number;
  jointPositions: { seam: "vertical" | "horizontal"; x: number; y: number; z: number; targets: string[] }[];
  pins: { diameter: number; length: number; clearance: number; count: number };
}

export function modularPlan(p: RackParams): ModularPlan {
  const L = layout(p);
  const clearance = num(p, "joint_clearance");
  const xCut = -num(p, "hook_spacing") * 25 / 36;
  const yCut = L.railYTop - (num(p, "rail_spacing") + num(p, "hook_drop")) / 2;
  const decorCutX = xCut;
  const side = L.side;

  const topTargets = ["Frame_TL", "Frame_TR"];
  const bottomTargets = ["Frame_BL", "Frame_BR"];
  const leftTargets = ["Frame_TL", "Frame_BL"];
  const rightTargets = ["Frame_TR", "Frame_BR"];
  const jointPositions: ModularPlan["jointPositions"] = [
    { seam: "vertical", x: xCut, y: L.H / 2 - 15, z: L.T / 2, targets: topTargets },
    { seam: "vertical", x: xCut, y: L.H / 2 - 47, z: L.T / 2, targets: topTargets },
    ...L.railYs.map((ry, i) => ({
      seam: "vertical" as const,
      x: xCut,
      y: ry,
      z: L.T / 2,
      targets: ry > yCut ? topTargets : bottomTargets,
    })),
    { seam: "horizontal", x: -(L.W / 2 - side / 2), y: yCut, z: L.T / 2, targets: leftTargets },
    { seam: "horizontal", x: L.W / 2 - side / 2, y: yCut, z: L.T / 2, targets: rightTargets },
  ];
  return {
    bed: [num(p, "printer_bed_width"), num(p, "printer_bed_depth")],
    frameCuts: { x: xCut, y: yCut },
    frameQuadrants: [
      { name: "Frame_BL", x0: -L.W / 2, x1: xCut, y0: -L.H / 2, y1: yCut },
      { name: "Frame_BR", x0: xCut, x1: L.W / 2, y0: -L.H / 2, y1: yCut },
      { name: "Frame_TL", x0: -L.W / 2, x1: xCut, y0: yCut, y1: L.H / 2 },
      { name: "Frame_TR", x0: xCut, x1: L.W / 2, y0: yCut, y1: L.H / 2 },
    ],
    decorCutX,
    jointPositions,
    pins: {
      diameter: 3.0,
      length: 10.0,
      clearance,
      count: jointPositions.length,
    },
  };
}

export function modularSplitCommands(p: RackParams): Cmd[] {
  const L = layout(p);
  const plan = modularPlan(p);
  const { x: xCut, y: yCut } = plan.frameCuts;
  const c = plan.pins.clearance;
  const cmds: Cmd[] = [
    // Split the structural frame into four printer-bed-sized quadrants.
    {
      command: "solid.split_body",
      params: { body: "Frame", plane: { origin: [xCut, 0, 0], normal: [1, 0, 0] }, name: "SplitFrameVertical" },
    },
    { command: "body.rename", params: { body: "Frame", name: "Frame_Right" } },
    { command: "body.rename", params: { body: "Frame (1)", name: "Frame_Left" } },
    {
      command: "solid.split_body",
      params: { body: "Frame_Right", plane: { origin: [0, yCut, 0], normal: [0, 1, 0] }, name: "SplitFrameRightHoriz" },
    },
    { command: "body.rename", params: { body: "Frame_Right", name: "Frame_TR" } },
    { command: "body.rename", params: { body: "Frame_Right (1)", name: "Frame_BR" } },
    {
      command: "solid.split_body",
      params: { body: "Frame_Left", plane: { origin: [0, yCut, 0], normal: [0, 1, 0] }, name: "SplitFrameLeftHoriz" },
    },
    { command: "body.rename", params: { body: "Frame_Left", name: "Frame_TL" } },
    { command: "body.rename", params: { body: "Frame_Left (1)", name: "Frame_BL" } },
    // Match each accent group to its own frame quadrant for co-printing.
    ...[0, 1, 2].flatMap((i) => {
      const [body, plus, minus] = [
        ["Decor", "Decor_Right", "Decor_Left"],
        ["Decor_Right", "Decor_TR", "Decor_BR"],
        ["Decor_Left", "Decor_TL", "Decor_BL"],
      ][i];
      const plane = i === 0 ? { origin: [xCut,0,0], normal: [1,0,0] }
        : { origin: [0,yCut,0], normal: [0,1,0] };
      return [
        { command: "solid.split_body", params: { body, plane, name: "Separate" + body } },
        { command: "body.rename", params: { body, name: plus } },
        { command: "body.rename", params: { body: body + " (1)", name: minus } },
      ];
    }),
  ];

  // Drill matching alignment-pin holes into both sides of every frame seam.
  const pinD = plan.pins.diameter;
  const holeD = pinD + 2 * c;
  const holeLen = plan.pins.length + 2 * c + 1.0;
  plan.jointPositions.forEach((j, i) => {
    const axis = j.seam === "vertical" ? [1, 0, 0] : [0, 1, 0];
    const base = j.seam === "vertical"
      ? [j.x - holeLen / 2, j.y, j.z]
      : [j.x, j.y - holeLen / 2, j.z];
    cmds.push({
      command: "solid.cylinder",
      params: {
        diameter: holeD,
        height: holeLen,
        base,
        axis,
        operation: "cut",
        targets: j.targets,
        name: `JointSeamHole${i + 1}`,
      },
    });
  });

  // Printable alignment pins (diameter 3 x 10 mm) for the seven seams.
  plan.jointPositions.forEach((j, i) => {
    const axis = j.seam === "vertical" ? [1, 0, 0] : [0, 1, 0];
    const base = j.seam === "vertical"
      ? [j.x - plan.pins.length / 2, j.y, j.z]
      : [j.x, j.y - plan.pins.length / 2, j.z];
    cmds.push({
      command: "solid.cylinder",
      params: {
        diameter: pinD,
        height: plan.pins.length,
        base,
        axis,
        operation: "new",
        body_name: `JointPin${i + 1}`,
        name: `JointPin${i + 1}Body`,
      },
    });
  });
  return cmds;
}

export function modularAssemblyCommands(p: RackParams): Cmd[] {
  const plan = modularPlan(p);
  const pins = plan.jointPositions.map((_, i) => `JointPin${i + 1}`);
  const cmds: Cmd[] = [...modularSplitCommands(p)];
  cmds.push({
    command: "appearance.assign",
    params: {
      bodies: ["DisplayPanel", "Frame_TL", "Frame_TR", "Frame_BL", "Frame_BR", ...pins],
      color: String(p.primary_color),
    },
  });
  cmds.push({
    command: "appearance.assign",
    params: { bodies: ["HeaderText", "Decor_TL", "Decor_TR", "Decor_BL", "Decor_BR"], color: String(p.accent_color) },
  });
  return cmds;
}
