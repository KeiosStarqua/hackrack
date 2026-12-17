import type { Cmd, RackParams } from "./parameters.ts";
import { layout, num } from "./parameters.ts";
import { extrude } from "./profile.ts";

export function panelCommands(p: RackParams): Cmd[] {
  const { T, panelBottom, panelTop } = layout(p);
  const c = num(p,"panel_fit_clearance"), w = num(p,"panel_width")/2;
  const rectangle = (gap: number): Cmd => ({ command: "sketch.rectangle.rounded", params: {
    p0: [-w-gap,panelBottom-gap], p1: [w+gap,panelTop+gap],
    radius: gap ? "panel_corner_radius + panel_fit_clearance" : "panel_corner_radius",
  } });
  return [
    ...extrude("DisplayPocket", "frame_thickness-panel_recess_depth",
      [rectangle(c)], "panel_recess_depth+1", "cut"),
    { command:"solid.chamfer", params:{body:"Frame", edges:[[0,panelTop+c,T]],distance:1.3,name:"DisplayReveal"} },
    ...extrude("PanelInsert","frame_thickness-panel_recess_depth+panel_fit_clearance",
      [rectangle(0)],"panel_thickness","new","DisplayPanel"),
    { command:"solid.chamfer", params:{body:"DisplayPanel", edges:[[0,panelTop,
      T-num(p,"panel_recess_depth")+c+num(p,"panel_thickness")]],distance:0.6,name:"InsertBevel"} },
  ];
}
