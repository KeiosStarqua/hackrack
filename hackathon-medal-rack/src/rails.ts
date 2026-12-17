import type { Cmd, RackParams } from "./parameters.ts";
import { layout, num } from "./parameters.ts";
import { bevel, extrude, polygon, type Point } from "./profile.ts";

export function railCommands(p: RackParams): Cmd[] {
  const { W, H, T, side, railH, railYs, bandBottom } = layout(p);
  const cmds: Cmd[] = [];
  const opening = W/2 - side;
  const windows: Cmd[] = [];
  const edges = [];
  for (const [i, y] of railYs.entries()) {
    const y0 = i ? railYs[i-1] + railH/2 : -H/2 - 5;
    const y1 = y - railH/2;
    windows.push({ command: "sketch.rectangle.rounded", params: {
      p0: [-opening,y0], p1: [opening,y1], radius: "opening_radius",
    } });
    // Keep the bottom open. A bevel across the hook roots would weaken them.
    if (i) edges.push([0,y1,T]);
  }
  windows.push({ command: "sketch.rectangle.rounded", params: {
    p0: [-opening,railYs.at(-1)! + railH/2], p1: [opening,bandBottom], radius: 3.5,
  } });
  cmds.push(...extrude("ThroughWindows", -1, windows, "frame_thickness+2", "cut"));
  edges.push([0,bandBottom,T]);
  cmds.push({ command: "solid.chamfer", params: { edges, body: "Frame", distance: 1, name: "WindowBevels" } });

  // Thick, tapered end caps seat each cross member on both side columns.
  for (const [i, y] of railYs.entries()) {
    const w = W/2 - 2.5, h = railH/2 - 1.3;
    const face: Point[] = [
      [-w,y+4],[-w+6,y+h+2.3],[-w+13,y+h+2.3],[-w+17,y+h],
      [w-17,y+h],[w-13,y+h+2.3],[w-6,y+h+2.3],[w,y+4],
      [w,y-4],[w-6,y-h-2.3],[w-13,y-h-2.3],[w-17,y-h],
      [-w+17,y-h],[-w+13,y-h-2.3],[-w+6,y-h-2.3],[-w,y-4],
    ];
    cmds.push(...extrude("Beam"+i, "frame_thickness", [polygon(face)],
      "rail_thickness-frame_thickness", "join"),
      bevel("BeamFacet"+i, face, num(p,"rail_thickness"), "rail_bevel"));
  }
  return cmds;
}
