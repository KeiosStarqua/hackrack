import type { Cmd, RackParams } from "./parameters.ts";

// Stage 07 — master J-hook (vertical stem, forward shelf, upturned retention lip)
// joined into the frame, then patterned 7 x 3 = 21 hooks.
export function hookCommands(_p: RackParams): Cmd[] {
  return [
    {
      command: "solid.box",
      params: {
        length: "hook_width",
        width: "rail_y_top - hook_top_y_bottom",
        height: "hook_thickness",
        center: ["hook_x0", "(rail_y_top + hook_top_y_bottom)/2", "frame_thickness - 2 + hook_thickness/2"],
        operation: "join",
        targets: ["Frame"],
        name: "HookStem",
      },
    },
    {
      command: "solid.box",
      params: {
        length: "hook_width",
        width: "hook_thickness",
        height: "hook_projection + 2",
        center: ["hook_x0", "hook_top_y_bottom + hook_thickness/2", "frame_thickness - 2 + (hook_projection + 2)/2"],
        operation: "join",
        targets: ["Frame"],
        name: "HookShelf",
      },
    },
    {
      command: "solid.box",
      params: {
        length: "hook_width",
        width: "hook_thickness + hook_tip_height",
        height: "hook_thickness",
        center: ["hook_x0", "hook_top_y_bottom + (hook_thickness + hook_tip_height)/2", "frame_thickness + hook_projection - hook_thickness/2"],
        operation: "join",
        targets: ["Frame"],
        name: "HookRetentionLip",
      },
    },
    {
      command: "solid.pattern.rectangular",
      params: {
        features: ["HookStem", "HookShelf", "HookRetentionLip"],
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

// Small test coupon: one integrated hook on a 60 x 20 x 8 mm rail coupon,
// a Ø3.5 mm joint hole and a separate Ø3 x 10 mm alignment pin.
export function hookCouponCommands(p: RackParams): Cmd[] {
  const bottom = "-(rail_height/2 + hook_drop)"; // -30 mm relative to rail centre
  return [
    {
      command: "solid.box",
      params: {
        length: 60,
        width: 20,
        height: "frame_thickness",
        center: [0, 0, "frame_thickness/2"],
        operation: "new",
        name: "CouponBase",
        body_name: "CouponBase",
      },
    },
    {
      command: "solid.box",
      params: {
        length: "hook_width",
        width: "rail_height/2 + hook_drop",
        height: "hook_thickness",
        center: [0, "(rail_height/2 + hook_drop)/2 * -1", "frame_thickness - 2 + hook_thickness/2"],
        operation: "join",
        targets: ["CouponBase"],
        name: "CouponHookStem",
      },
    },
    {
      command: "solid.box",
      params: {
        length: "hook_width",
        width: "hook_thickness",
        height: "hook_projection + 2",
        center: [0, `${bottom} + hook_thickness/2`, "frame_thickness - 2 + (hook_projection + 2)/2"],
        operation: "join",
        targets: ["CouponBase"],
        name: "CouponHookShelf",
      },
    },
    {
      command: "solid.box",
      params: {
        length: "hook_width",
        width: "hook_thickness + hook_tip_height",
        height: "hook_thickness",
        center: [0, `${bottom} + (hook_thickness + hook_tip_height)/2`, "frame_thickness + hook_projection - hook_thickness/2"],
        operation: "join",
        targets: ["CouponBase"],
        name: "CouponHookLip",
      },
    },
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
