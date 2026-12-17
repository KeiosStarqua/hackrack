import type { Cmd } from "./parameters.ts";

export type Point = [number, number];
export const polygon = (points: Point[]): Cmd => ({
  command: "sketch.line", params: { points, closed: true },
});

export function extrude(name: string, offset: number | string, curves: Cmd[],
  distance: number | string, operation: "new" | "join" | "cut", body = "Frame"): Cmd[] {
  return [
    { command: "sketch.create", params: { name: name + "Profile", plane: "XY", offset } },
    ...curves,
    { command: "sketch.finish", params: {} },
    { command: "solid.extrude", params: {
      name, operation, distance, ...(operation === "new" ? { body_name: body } : { targets: [body] }),
    } },
  ];
}

// Pick one midpoint per straight edge, away from corner vertices.
export function bevel(name: string, points: Point[], z: number, distance: number | string, body = "Frame"): Cmd {
  const edges = points.map(([x, y], i) => {
    const [u, v] = points[(i+1) % points.length];
    return [(x+u)/2, (y+v)/2, z];
  });
  return { command: "solid.chamfer", params: { name, body, edges, distance } };
}
