import type { Cmd, RackParams } from "./parameters.ts";

// Stage 02 — structural frame outer silhouette with chamfered corners.
export function frameCommands(p: RackParams): Cmd[] {
  const W = Number(p.rack_width);
  const H = Number(p.rack_height);
  const T = Number(p.frame_thickness);
  return [
    {
      command: "solid.box",
      params: {
        length: "rack_width",
        width: "rack_height",
        height: "frame_thickness",
        center: [0, 0, "frame_thickness/2"],
        operation: "new",
        name: "FramePlate",
        body_name: "Frame",
      },
    },
    {
      command: "solid.chamfer",
      params: {
        edges: [
          [-W / 2, H / 2, T / 2],
          [W / 2, H / 2, T / 2],
          [-W / 2, -H / 2, T / 2],
          [W / 2, -H / 2, T / 2],
        ],
        distance: "corner_chamfer",
        name: "FrameCornerChamfers",
      },
    },
  ];
}
