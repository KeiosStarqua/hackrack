import type { Cmd, RackParams } from "./parameters.ts";
import { layout, num } from "./parameters.ts";
import { bevel, extrude, polygon, type Point } from "./profile.ts";

// Offset the centreline on both sides with mitred 45° bends. Each pad is
// a major circular arc, tangent-free where it meets the narrower conductor.
function conductor(path: Point[], width: number, diameter: number): Cmd[] {
  const r = diameter/2, h = width/2, inset = Math.sqrt(r*r-h*h);
  const side = (points: Point[]): Point[] => {
    const normals = points.slice(1).map(([x,y],i) => {
      const dx=x-points[i][0], dy=y-points[i][1], len=Math.hypot(dx,dy);
      return [-dy/len,dx/len];
    });
    return points.map(([x,y],i) => {
      const [a,b] = normals[Math.max(0,i-1)];
      const [c,d] = normals[Math.min(i,normals.length-1)];
      const m = h/(1+a*c+b*d);
      const shift = i===0 ? inset : i===points.length-1 ? -inset : 0;
      return [x+m*(a+c)+shift*b,y+m*(b+d)-shift*a];
    });
  };
  const left = side(path), right = side([...path].reverse());
  const pad = (a: Point[], b: Point[], centre: Point): Cmd => {
    const start=a.at(-1)!, end=b[0];
    const through = centre.map((v,i)=>v+r*(v-(start[i]+end[i])/2)/inset);
    return { command:"sketch.arc.three_point", params:{start,through,end} };
  };
  return [
    {command:"sketch.line",params:{points:left}},pad(left,right,path.at(-1)!),
    {command:"sketch.line",params:{points:right}},pad(right,left,path[0]),
  ];
}

export function decorationCommands(p: RackParams): Cmd[] {
  const { W,H,T,railYs,bandTop,bandBottom } = layout(p);
  const armor=T+num(p,"armor_height"), rail=num(p,"rail_thickness");
  const relief=num(p,"accent_height"), depth=num(p,"channel_depth");
  const cmds: Cmd[]=[], groups: string[]=[];
  function blue(name:string, z:number, profiles:Cmd[], count:number, height:string) {
    cmds.push(...extrude(name,z,profiles,height,"new",name));
    for(let i=0;i<count;i++) groups.push(i===0?name:name+" ("+(i+1)+")");
  }
  function plate(name:string,z:number,points:Point[],facet=0.65) {
    blue(name,z,[polygon(points)],1,"accent_height");
    cmds.push(bevel(name+"Facet",points,z+relief,facet,name));
  }
  function routes(name:string,z:number,paths:Point[][]) {
    const outlines=(d:number)=>paths.flatMap(path=>conductor(path,
      num(p,"circuit_trace_width")+2*d,num(p,"circuit_terminal_diameter")+2*d));
    cmds.push(...extrude(name+"Channels",z-depth,outlines(num(p,"channel_margin")),depth+0.5,"cut"));
    blue(name,z-depth,outlines(0),paths.length,"circuit_trace_height");
  }
  const header: Point[][]=[], pillars:Point[][]=[], bars:Point[][]=[];
  const y=H/2-num(p,"header_height");
  const center: Point[]=[[-28,y+14],[-21,y+14],[-14,y+7],[14,y+7],[21,y+14],[28,y+14],
    [16,y+2],[-16,y+2]];
  plate("Decor",T,center);
  for(const s of [-1,1]) {
    const tag=s<0?"L":"R";
    const mirror=(path:Point[]):Point[]=>path.map(([x,y])=>[s*x,y]);
    const edge=(path:Point[])=>mirror(path.map(([d,y])=>[W/2-d,y]));
    const mx=s*(W/2-num(p,"mounting_edge_distance")), my=H/2-num(p,"mounting_edge_distance");
    const rings=(gap:number)=>[8.4+gap,6.3-gap].map(radius=>({
      command:"sketch.circle.center",params:{center:[mx,my],radius}
    }));
    cmds.push(...extrude("RimSeat"+tag,armor-depth,rings(0.25),depth+0.5,"cut"));
    blue("Rim"+tag,armor-depth,rings(0),1,"circuit_trace_height");
    // Upper corner seams, vent blades, and two stepped shin plates.
    plate("Crown"+tag,T,edge([[40,H/2-3],[35,H/2-11],[35,H/2-26],
      [24,H/2-37],[24,H/2-44],[30,H/2-50],[24,H/2-50],[20,H/2-46],
      [20,H/2-35],[31,H/2-24],[31,H/2-10],[35,H/2-3]]));
    plate("Wing"+tag,armor,edge([[5,bandTop+7],[13,bandTop-1],[13,bandTop-26],[5,bandTop-34]]));
    for(let i=0;i<3;i++){
      const a=bandTop-30-i*8;
      plate("Fin"+tag+i,armor,edge([[13,a],[13,a-4.5],[5,a-12.5],[5,a-8]]),0.5);
    }
    plate("Heel"+tag,armor,edge([[5,bandBottom+13],[13,bandBottom+21],
       [13,bandBottom+4],[7,bandBottom-2],[5,bandBottom-2]]));
    for(let i=1;i<railYs.length;i++) {
      const a=railYs[i]-12, b=railYs[i-1]+12;
      plate("Spine"+tag+i,T,edge([[3,a],[13,a-4],[13,b+6],[3,b-1]]),0.9);
    }
    header.push(mirror([[24,y+3],[37,y+16],[83,y+16],[88,y+11],[114,y+11]]),
      mirror([[47,y+9],[77,y+9],[83,y+3],[118,y+3],[128,y+13],[128,y+17]]));
    pillars.push(edge([[20,bandTop-3],[20,bandBottom+26],[27,bandBottom+19],[27,bandBottom+8]]),
      edge([[30,bandTop-4],[30,bandTop-24],[26,bandTop-28],[26,bandTop-39]]));
    for(const ry of railYs) bars.push(mirror([[28,ry+1.9],[35,ry+1.9],[39,ry-2.1],
      [116,ry-2.1],[120,ry+1.9],[131,ry+1.9]]));
  }
  for(const [i,ry] of railYs.entries()) {
    plate("RailShield"+i,rail,[[-24,ry],[-19.5,ry+4.5],[19.5,ry+4.5],
      [24,ry],[19.5,ry-4.5],[-19.5,ry-4.5]]);
  }
  routes("HeaderBus",T,header);
  routes("PillarBus",armor,pillars);
  routes("RailBus",rail,bars);
  cmds.push({command:"solid.combine",params:{target:"Decor",tools:groups.slice(1),
    operation:"join",touching:"one_body",name:"CombineDecorations"}});
  cmds.push(...sideInlays());
  return cmds;
}

// Side laminations follow the same YZ radii as the hook, offset towards
// its centreline. Joining the seed to Decor keeps the pattern count live.
function sideInlays(): Cmd[] {
  const out: Cmd[]=[];
  for (const s of [-1,1]) {
    const name=s<0?"LeftStripe":"RightStripe";
    const b="hook_top_y_bottom", t="hook_thickness", f="frame_thickness";
    const z=f+"+hook_projection", hi=b+"+"+t+"+hook_tip_height-3";
    const u="stripe_inset", lo=b+"+"+u, inner=b+"+"+t+"-"+u;
    const root="rail_y_top-rail_height/2-4";
    out.push(
      {command:"sketch.create",params:{plane:"YZ",offset:s<0?"hook_x0-hook_width/2":"hook_x0+hook_width/2",name:name+"Path"}},
      {command:"sketch.line",params:{closed:true,points:[
        [root,f+"-"+t+"+"+u],[root,f+"-"+u],[inner,f+"-"+u],
        [inner,z+"-"+t+"+"+u],[hi,z+"-"+t+"+"+u],[hi,z+"-"+u],
        [lo,z+"-"+u],[lo,f+"-"+t+"+"+u],
      ]}},
    );
    for(const [i,radius] of [[2,"hook_root_radius+stripe_inset"],[7,"hook_root_radius+hook_thickness-stripe_inset"],
      [3,"hook_tip_radius+stripe_inset"],[6,"hook_tip_radius+hook_thickness-stripe_inset"]] as const) {
      out.push({command:"sketch.fillet",params:{a:"l"+i,b:"l"+(i+1),radius}});
    }
    out.push(
      {command:"sketch.finish",params:{}},
      {command:"solid.extrude",params:{distance:"stripe_depth",direction:s<0?"negative":"positive",
        operation:"join",targets:["Decor"],touching:"one_body",name}},
      {command:"solid.pattern.rectangular",params:{features:[name],dir1:[1,0,0],count1:"hooks_per_rail",
        spacing1:"hook_spacing",dir2:[0,-1,0],count2:"rail_count",spacing2:"rail_spacing",name:name+"Array"}},
    );
  }
  return out;
}
