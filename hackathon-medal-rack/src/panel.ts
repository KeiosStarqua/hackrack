import type { Cmd, RackParams } from "./parameters.ts";
import { layout } from "./parameters.ts";

// Stage 05 — recessed display panel pocket plus a removable dark panel insert.
export function panelCommands(p: RackParams): Cmd[] {
  const L = layout(p);
  const T = L.T;
  const clearance = Number(p.panel_fit_clearance);
  const recess = Number(p.panel_recess_depth);
  const thickness = Number(p.panel_thickness);
  const r = Number(p.panel_corner_radius);
  const halfW = Number(p.panel_width) / 2;
  const halfH = Number(p.panel_height) / 2;
  const panelZ0 = T - recess + clearance;
  const panelZMid = panelZ0 + thickness / 2;
  const cmds: Cmd[] = [
    {
      command: "solid.box",
      params: {
        length: "panel_width + 2*panel_fit_clearance",
        width: "panel_height + 2*panel_fit_clearance",
        height: "panel_recess_depth + 1",
        center: [0, "panel_center_y", "frame_thickness - panel_recess_depth/2 + 0.5"],
        operation: "cut",
        targets: ["Frame"],
        name: "DisplayPanelPocket",
      },
    },
    {
      command: "solid.box",
      params: {
        length: "panel_width",
        width: "panel_height",
        height: "panel_thickness",
        center: [0, "panel_center_y", "frame_thickness - panel_recess_depth + panel_fit_clearance + panel_thickness/2"],
        operation: "new",
        name: "DisplayPanelInsert",
        body_name: "DisplayPanel",
      },
    },
  ];
  if (r > 0) {
    cmds.push({
      command: "solid.fillet",
      params: {
        edges: [
          [-halfW, L.panelCenterY - halfH, panelZMid],
          [halfW, L.panelCenterY - halfH, panelZMid],
          [-halfW, L.panelCenterY + halfH, panelZMid],
          [halfW, L.panelCenterY + halfH, panelZMid],
        ],
        radius: "panel_corner_radius",
        body: "DisplayPanel",
        name: "DisplayPanelCornerFillets",
      },
    });
  }
  return cmds;
}
