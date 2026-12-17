import type { Cmd, RackParams } from "./parameters.ts";
import { num } from "./parameters.ts";

// Stage 06 — remove stock between horizontal bands to open the three structural rails.
export function railCommands(p: RackParams): Cmd[] {
  const railCount = num(p, "rail_count");
  const cmds: Cmd[] = [];
  // Open region below the lowest rail, above the bottom frame border.
  cmds.push({
    command: "solid.box",
    params: {
      length: "rack_width - 2*frame_side_width",
      width: "rail_y_bottom - rail_height/2 + rack_height/2 - frame_side_width",
      height: "frame_thickness + 2",
      center: [0, "(-rack_height/2 + frame_side_width + rail_y_bottom - rail_height/2)/2", "frame_thickness/2"],
      operation: "cut",
      targets: ["Frame"],
      name: "OpeningBelowBottomRail",
    },
  });
  // Open regions between adjacent rails; residual plate bands are the rails.
  for (let i = 0; i < railCount - 1; i++) {
    cmds.push({
      command: "solid.box",
      params: {
        length: "rack_width - 2*frame_side_width",
        width: "rail_spacing - rail_height",
        height: "frame_thickness + 2",
        center: [0, `rail_y_bottom + ${i + 0.5}*rail_spacing`, "frame_thickness/2"],
        operation: "cut",
        targets: ["Frame"],
        name: `OpeningBetweenRails${i + 1}`,
      },
    });
  }
  return cmds;
}
