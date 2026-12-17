import type { Cmd, RackParams } from "./parameters.ts";

// Stage 03 — two symmetric top mounting holes with front screw-head recesses.
export function mountingCommands(_p: RackParams): Cmd[] {
  const hole = (side: "Left" | "Right") => ({
    command: "solid.hole",
    params: {
      position: [side === "Left" ? "-mount_hole_x" : "mount_hole_x", "mount_hole_y", "frame_thickness"],
      diameter: "mounting_hole_diameter",
      type: "counterbore",
      cb_diameter: "screw_head_recess_diameter",
      cb_depth: "screw_head_recess_depth",
      name: `MountHole${side}`,
    },
  });
  return [hole("Left"), hole("Right")];
}
