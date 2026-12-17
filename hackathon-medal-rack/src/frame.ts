import type { Cmd, RackParams } from "./parameters.ts";
import { layout, num } from "./parameters.ts";
import { bevel, extrude, polygon, type Point } from "./profile.ts";

export function frameCommands(p: RackParams): Cmd[] {
  const { W, H, T, railYBottom, railH } = layout(p);
  const top = H/2, w = W/2, c = num(p, "corner_chamfer");
  const foot = railYBottom - railH/2 - num(p, "bottom_clearance");
  const outline: Point[] = [
    [-w+c,top],[w-c,top],[w,top-c],[w,foot+10],[w-10,foot],
    [-w+10,foot],[-w,foot+10],[-w,top-c],
  ];
  return [
    ...extrude("FramePlate", 0, [polygon(outline)], "frame_thickness", "new"),
    bevel("PerimeterFacet", outline, T, "edge_bevel"),
    bevel("RearEdgeBreak", outline, 0, 0.6),
  ];
}
