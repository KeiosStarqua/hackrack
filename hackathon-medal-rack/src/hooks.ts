import type { Cmd, RackParams } from "./parameters.ts";

// V2 smooth J profile in the YZ plane: stem, curved root (r4, outer r10),
// forward shelf, upturned rounded tip (r3), extruded across hook_width.
function hookProfileCommands(opts: {
  sketchOffset: string;
  railTopY: string;
  bottomY: string;
  target: string;
  sketchName: string;
  extrudeName: string;
}): Cmd[] {
  const { sketchOffset, railTopY, bottomY, target, sketchName, extrudeName } = opts;
  const shelfY = `${bottomY} + hook_thickness`;
  const tipY = `${bottomY} + hook_thickness + hook_tip_height`;
  const zBack = "frame_thickness - hook_thickness";
  const zFront = "frame_thickness";
  const zLipBack = "frame_thickness + hook_projection - hook_thickness";
  const zMax = "frame_thickness + hook_projection";
  return [
    {
      command: "sketch.create",
      params: { plane: "YZ", offset: sketchOffset, name: sketchName },
    },
    {
      command: "sketch.line",
      params: {
        points: [
          [railTopY, 0],
          [railTopY, zFront],
          [shelfY, zFront],
          [shelfY, zLipBack],
          [tipY, zLipBack],
          [tipY, zMax],
          [bottomY, zMax],
          [bottomY, zBack],
          // The rear gusset grows from 6 to 8 mm at the rail and lands on the bed.
          [railTopY + " - rail_height/2 - 10", zBack],
          [railTopY + " - rail_height/2 - 3", 0],
        ],
        closed: true,
      },
    },
    { command: "sketch.fillet", params: { a: "l2", b: "l3", radius: "hook_root_radius" } },
    { command: "sketch.fillet", params: { a: "l7", b: "l8", radius: "hook_root_radius + hook_thickness" } },
    { command: "sketch.fillet", params: { a: "l3", b: "l4", radius: "hook_tip_radius" } },
    { command: "sketch.fillet", params: { a: "l6", b: "l7", radius: "hook_tip_radius + hook_thickness" } },
    { command: "sketch.fillet", params: { a: "l4", b: "l5", radius: "hook_tip_radius" } },
    { command: "sketch.fillet", params: { a: "l5", b: "l6", radius: "hook_tip_radius" } },
    { command: "sketch.fillet", params: { a: "l8", b: "l9", radius: "hook_root_radius" } },
    { command: "sketch.fillet", params: { a: "l9", b: "l10", radius: "hook_root_radius" } },
    { command: "sketch.solve", params: {} },
    { command: "sketch.finish", params: {} },
    {
      command: "solid.extrude",
      params: {
        sketch: sketchName,
        distance: "hook_width",
        operation: "join",
        targets: [target],
        name: extrudeName,
      },
    },
  ];
}

// Stage 07 — master J-hook (vertical stem, forward shelf, upturned retention lip)
// joined into the frame, then patterned 7 x 3 = 21 hooks.
export function hookCommands(_p: RackParams): Cmd[] {
  return [
    ...hookProfileCommands({
      sketchOffset: "hook_x0 - hook_width/2",
      railTopY: "rail_y_top",
      bottomY: "hook_top_y_bottom",
      target: "Frame",
      sketchName: "HookProfileSketch",
      extrudeName: "HookProfile",
    }),
    {
      command: "solid.pattern.rectangular",
      params: {
        features: ["HookProfile"],
        dir1: [1, 0, 0],
        count1: "hooks_per_rail",
        spacing1: "hook_spacing",
        dir2: [0, -1, 0],
        count2: "rail_count",
        spacing2: "rail_spacing",
        name: "MedalHookPattern",
      },
    },
  ];
}

// Small test coupon: one integrated hook on a 60 x 18 x 8 mm rail coupon,
// a Ø3.5 mm joint hole and a separate Ø3 x 10 mm alignment pin.
export function hookCouponCommands(p: RackParams): Cmd[] {
  const bottom = "-(rail_height/2 + hook_drop)"; // -36 mm relative to rail centre
  return [
    {
      command: "solid.box",
      params: {
        length: 60,
        width: "rail_height",
        height: "frame_thickness",
        center: [0, 0, "frame_thickness/2"],
        operation: "new",
        name: "CouponBase",
        body_name: "CouponBase",
      },
    },
    ...hookProfileCommands({
      sketchOffset: "-hook_width/2",
      railTopY: "0",
      bottomY: bottom,
      target: "CouponBase",
      sketchName: "CouponHookProfileSketch",
      extrudeName: "CouponHookProfile",
    }),
    {
      command: "solid.cylinder",
      params: {
        diameter: "3 + 2*joint_clearance",
        height: "frame_thickness + 2",
        base: [24, 0, -1],
        operation: "cut",
        targets: ["CouponBase"],
        name: "CouponJointHole",
      },
    },
    {
      command: "solid.cylinder",
      params: {
        diameter: 3,
        height: 10,
        base: [-24, 18, 0],
        operation: "new",
        name: "CouponPin",
        body_name: "CouponPin",
      },
    },
    {
      command: "appearance.assign",
      params: { bodies: ["CouponBase"], color: String(p.primary_color) },
    },
    {
      command: "appearance.assign",
      params: { bodies: ["CouponPin"], color: String(p.accent_color) },
    },
  ];
}
