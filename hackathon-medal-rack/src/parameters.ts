// Shared parameter and command types for the SolidCraft-native generator.
export interface RackParams {
  [key: string]: number | string;
}

export interface Cmd {
  command: string;
  params?: Record<string, unknown>;
}

export const countParams = new Set([
  "rail_count",
  "hooks_per_rail",
]);

const metaKeys = new Set([
  "header_text", "primary_color", "accent_color",
]);

const derived: [string, string, string][] = [
  ["rail_y_bottom", "-rack_height/2 + frame_side_width + bottom_clearance + hook_drop + rail_height/2", "mm"],
  ["rail_y_top", "rail_y_bottom + (rail_count - 1) * rail_spacing", "mm"],
  ["panel_bottom", "rail_y_top + rail_height/2 + 4", "mm"],
  ["panel_center_y", "panel_bottom + panel_height/2", "mm"],
  ["panel_band_bottom", "panel_center_y - panel_height/2 - panel_band_margin", "mm"],
  ["panel_band_top", "panel_center_y + panel_height/2 + panel_band_margin", "mm"],
  ["hook_x0", "-(hooks_per_rail - 1) * hook_spacing / 2", "mm"],
  ["hook_top_y_bottom", "rail_y_top - rail_height/2 - hook_drop", "mm"],
  ["hook_bottom_y_bottom", "rail_y_bottom - rail_height/2 - hook_drop", "mm"],
  ["mount_hole_x", "rack_width/2 - mounting_edge_distance", "mm"],
  ["mount_hole_y", "rack_height/2 - mounting_edge_distance", "mm"],
];

export function parameterCommands(p: RackParams): Cmd[] {
  const cmds: Cmd[] = [];
  for (const [name, value] of Object.entries(p)) {
    if (metaKeys.has(name) || typeof value !== "number") continue;
    const unitless = countParams.has(name);
    cmds.push({
      command: "parameters.add",
      params: {
        name,
        expression: unitless ? String(value) : `${value} mm`,
        unit: unitless ? "" : "mm",
      },
    });
  }
  for (const [name, expression, unit] of derived) {
    cmds.push({ command: "parameters.add", params: { name, expression, unit } });
  }
  return cmds;
}

export function num(p: RackParams, key: string): number {
  const value = p[key];
  if (typeof value !== "number") throw new Error(`parameter ${key} must be numeric`);
  return value;
}

export function layout(p: RackParams) {
  const W = num(p, "rack_width");
  const H = num(p, "rack_height");
  const T = num(p, "frame_thickness");
  const railH = num(p, "rail_height");
  const railDrop = num(p, "hook_drop");
  const bottomClear = num(p, "bottom_clearance");
  const side = num(p, "frame_side_width");
  const railSpacing = num(p, "rail_spacing");
  const railCount = num(p, "rail_count");
  const railYBottom = -H / 2 + side + bottomClear + railDrop + railH / 2;
  const railYs = Array.from({ length: railCount }, (_, i) => railYBottom + i * railSpacing);
  const railYTop = railYs[railYs.length - 1];
  const panelBottom = railYTop + railH / 2 + 4;
  const panelCenterY = panelBottom + num(p, "panel_height") / 2;
  const panelTop = panelCenterY + num(p, "panel_height") / 2;
  const bandMargin = num(p, "panel_band_margin");
  const bandBottom = panelBottom - bandMargin;
  const bandTop = panelTop + bandMargin;
  return { W, H, T, side, railH, railYs, railYBottom, railYTop, panelBottom, panelCenterY, panelTop, bandBottom, bandTop };
}
