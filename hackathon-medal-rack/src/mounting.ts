import type { Cmd, RackParams } from "./parameters.ts";
import { layout, num } from "./parameters.ts";
import { bevel, extrude, polygon, type Point } from "./profile.ts";

export function mountingCommands(p: RackParams): Cmd[] {
  const { W, H, T, bandBottom: b, bandTop: t } = layout(p);
  const front = T + num(p,"armor_height");
  const cmds: Cmd[] = [];
  for (const sign of [-1,1]) {
    const side = sign > 0 ? "Right" : "Left";
    const mirror = (path: Point[]): Point[] => path.map(([x,y])=>[sign*(W/2-x),y]);
    const top = H/2;
    const shoulder = mirror([[3,top-20],[20,top-3],[34,top-3],[29,top-10],
      [29,top-24],[18,top-35],[18,top-47],[12,top-53],[3,top-44]]);
    const guard = mirror([[3,t+12],[11,t+4],[28,t+4],[36,t-4],[36,b+10],
      [27,b+1],[19,b+1],[13,b-5],[3,b-5]]);
    for (const [name, face] of [["Shoulder",shoulder],["Guard",guard]] as const) {
      cmds.push(...extrude(name+side,"frame_thickness",[polygon(face)],"armor_height","join"),
        bevel(name+side+"Facet",face,front,1.5));
    }
    cmds.push({command:"solid.hole",params:{
      position:[sign<0 ? "-mount_hole_x":"mount_hole_x","mount_hole_y","frame_thickness+armor_height"],
      diameter:"mounting_hole_diameter",type:"counterbore",cb_diameter:"screw_head_recess_diameter",
      cb_depth:"screw_head_recess_depth",name:"Recess"+side,
    }});
  }
  return cmds;
}
