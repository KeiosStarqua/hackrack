import { Box3, BufferAttribute, BufferGeometry, Vector3 } from 'three'

import type { BodyGroup } from './types'

export type MeshPart = {
  body?: BodyGroup
  id: string
  name: string
  geometry: BufferGeometry
  bounds: Box3
}

export type MeshSplit = {
  parts: MeshPart[]
  volume: number
  watertight: boolean
  triangles: number
  bounds: Box3
}

const EPS = 1e-3
const RAIL_COUNT = 3

type Box = [number, number, number, number, number, number]

// Only the classic publication has a fused body with this feature pattern.
function validParams(params: Record<string, number>) {
  const lengths = ['W', 'H', 'T', 'panel_w', 'panel_h', 'panel_depth', 'rail_w', 'rail_h',
    'rail_d', 'rail_spacing', 'hook_count', 'hook_spacing', 'hook_w', 'hook_reach',
    'shelf_t', 'lip_h', 'lip_t']
  return ['panel_y', 'rail_y_top', 'emb'].every(k => Number.isFinite(params[k])) &&
    lengths.every(k => Number.isFinite(params[k]) && params[k] > 0) &&
    Number.isInteger(params.hook_count)
}

function inBox(p: [number, number, number], box: Box): boolean {
  return (
    p[0] >= box[0] - EPS &&
    p[0] <= box[1] + EPS &&
    p[1] >= box[2] - EPS &&
    p[1] <= box[3] + EPS &&
    p[2] >= box[4] - EPS &&
    p[2] <= box[5] + EPS
  )
}

function makeGeometry(coords: Float32Array, triIndices: number[]): BufferGeometry {
  const positions = new Float32Array(triIndices.length * 9)
  for (let i = 0; i < triIndices.length; i++) {
    const src = triIndices[i] * 9
    positions.set(coords.subarray(src, src + 9), i * 9)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  return geometry
}

function measure(
  coords: Float32Array,
  triCount: number,
): { volume: number; watertight: boolean; bounds: Box3 } {
  const bounds = new Box3()
  const point = new Vector3()
  const edges = new Map<string, number>()
  let signedVolume = 0

  for (let i = 0; i < triCount; i++) {
    const o = i * 9
    const ax = coords[o]
    const ay = coords[o + 1]
    const az = coords[o + 2]
    const bx = coords[o + 3]
    const by = coords[o + 4]
    const bz = coords[o + 5]
    const cx = coords[o + 6]
    const cy = coords[o + 7]
    const cz = coords[o + 8]

    signedVolume +=
      (ax * (by * cz - bz * cy) +
        ay * (bz * cx - bx * cz) +
        az * (bx * cy - by * cx)) /
      6

    bounds.expandByPoint(point.set(ax, ay, az))
    bounds.expandByPoint(point.set(bx, by, bz))
    bounds.expandByPoint(point.set(cx, cy, cz))

    const verts: Array<[number, number, number]> = [
      [ax, ay, az],
      [bx, by, bz],
      [cx, cy, cz],
    ]
    for (let e = 0; e < 3; e++) {
      const u = verts[e]
      const v = verts[(e + 1) % 3]
      const ku = `${Math.round(u[0] * 10000)},${Math.round(u[1] * 10000)},${Math.round(u[2] * 10000)}`
      const kv = `${Math.round(v[0] * 10000)},${Math.round(v[1] * 10000)},${Math.round(v[2] * 10000)}`
      const key = ku < kv ? `${ku}|${kv}` : `${kv}|${ku}`
      edges.set(key, (edges.get(key) ?? 0) + 1)
    }
  }

  let watertight = true
  for (const count of edges.values()) {
    if (count !== 2) {
      watertight = false
      break
    }
  }

  return { volume: Math.abs(signedVolume), watertight, bounds }
}

function genericSplit(
  coords: Float32Array,
  triCount: number,
  metrics: { volume: number; watertight: boolean; bounds: Box3 },
): MeshSplit {
  const geometry = makeGeometry(
    coords,
    Array.from({ length: triCount }, (_, i) => i),
  )
  const bounds = geometry.boundingBox?.clone() ?? metrics.bounds.clone()
  return {
    parts: [{ id: 'part-1', name: 'Model', geometry, bounds }],
    volume: metrics.volume,
    watertight: metrics.watertight,
    triangles: triCount,
    bounds: metrics.bounds.clone(),
  }
}

export function splitMesh(
  source: BufferGeometry,
  params: Record<string, number>,
  groups?: BodyGroup[],
): MeshSplit {
  const position = source.getAttribute('position') as BufferAttribute
  if (source.index || !(position.array instanceof Float32Array) || position.count % 3)
    throw new Error('Expected unindexed STL triangles')
  const coords = position.array
  const triCount = position.count / 3

  if (groups?.length) {
    if (groups.reduce((n, g) => n + g.triangles, 0) !== triCount)
      throw new Error('Mesh differs from publication')
    let offset = 0
    const parts = groups.map(body => {
      const start = offset
      offset += body.triangles * 9
      const geometry = new BufferGeometry()
      geometry.setAttribute('position', new BufferAttribute(coords.subarray(start, offset), 3))
      geometry.computeVertexNormals()
      geometry.computeBoundingBox()
      return { id: body.name, name: body.name.replace(/([a-z])([A-Z])/g, '$1 $2'),
        geometry, body, bounds: geometry.boundingBox! }
    })
    const metrics = parts.map(({geometry, body}) =>
      measure(geometry.getAttribute('position').array as Float32Array, body.triangles))
    return {
      parts, triangles: triCount,
      volume: metrics.reduce((sum, m) => sum + m.volume, 0),
      watertight: metrics.every(m => m.watertight),
      bounds: metrics.reduce((box, m) => box.union(m.bounds), new Box3()),
    }
  }

  const metrics = measure(coords, triCount)

  if (!validParams(params)) {
    return genericSplit(coords, triCount, metrics)
  }

  const p = params
  const railBoxes: Box[] = []
  for (let r = 0; r < RAIL_COUNT; r++) {
    const yc = p.rail_y_top - r * p.rail_spacing
    railBoxes.push([
      -p.rail_w / 2,
      p.rail_w / 2,
      yc - p.rail_h / 2,
      yc + p.rail_h / 2,
      p.T,
      p.T + p.rail_d,
    ])
  }

  const hooks: Array<{ id: string; rail: number; shelf: Box; lip: Box }> = []
  for (let r = 0; r < RAIL_COUNT; r++) {
    const yc = p.rail_y_top - r * p.rail_spacing
    const shelfCenterY = yc - p.rail_h / 2 - p.shelf_t / 2 + p.emb / 2
    const shelfHalfY = (p.shelf_t + p.emb) / 2
    // HookShelf in hackrack.sc overlaps the rail by 1 mm.
    const shelfZMin = p.T + p.rail_d - 1
    const shelfZMax = shelfZMin + p.hook_reach
    const lipYMin = yc - p.rail_h / 2 - p.shelf_t
    for (let j = 0; j < p.hook_count; j++) {
      const xc = -((p.hook_count - 1) * p.hook_spacing) / 2 + j * p.hook_spacing
      const xMin = xc - p.hook_w / 2
      const xMax = xc + p.hook_w / 2
      hooks.push({
        id: `hook-${r + 1}-${j + 1}`,
        rail: r,
        shelf: [xMin, xMax, shelfCenterY - shelfHalfY, shelfCenterY + shelfHalfY, shelfZMin, shelfZMax],
        lip: [xMin, xMax, lipYMin, lipYMin + p.lip_h, shelfZMax - p.lip_t, shelfZMax],
      })
    }
  }

  const buckets = new Map<string, number[]>()
  const add = (id: string, t: number) => {
    let list = buckets.get(id)
    if (!list) {
      list = []
      buckets.set(id, list)
    }
    list.push(t)
  }

  const panelFloorZ = p.T - p.panel_depth
  for (let t = 0; t < triCount; t++) {
    const o = 9 * t
    const c: [number, number, number] = [
      (coords[o] + coords[o+3] + coords[o+6]) / 3,
      (coords[o+1] + coords[o+4] + coords[o+7]) / 3,
      (coords[o+2] + coords[o+5] + coords[o+8]) / 3,
    ]
    let id = 'plate'

    if (
      Math.abs(c[2] - panelFloorZ) <= EPS &&
      Math.abs(c[0]) <= p.panel_w / 2 + EPS &&
      Math.abs(c[1] - p.panel_y) <= p.panel_h / 2 + EPS
    ) {
      id = 'panel'
    } else {
      let matched = false
      for (const hook of hooks) {
        if (
          (inBox(c, hook.shelf) || inBox(c, hook.lip)) &&
          !inBox(c, railBoxes[hook.rail])
        ) {
          id = hook.id
          matched = true
          break
        }
      }
      if (!matched) {
        for (let r = 0; r < RAIL_COUNT; r++) {
          if (inBox(c, railBoxes[r])) {
            id = `rail-${r + 1}`
            break
          }
        }
      }
    }
    add(id, t)
  }

  const defs: Array<{ id: string; name: string }> = [
    { id: 'plate', name: 'Back plate' },
    { id: 'panel', name: 'Recessed panel floor' },
    ...railBoxes.map((_, r) => ({ id: `rail-${r + 1}`, name: `Rail ${r + 1}` })),
    ...hooks.map((h) => ({
      id: h.id,
      name: `Hook ${h.id.slice('hook-'.length)}`,
    })),
  ]

  const parts: MeshPart[] = []
  for (const def of defs) {
    const list = buckets.get(def.id) ?? []
    if (!list.length) continue
    const geometry = makeGeometry(coords, list)
    const bounds = geometry.boundingBox?.clone() ?? new Box3()
    parts.push({ id: def.id, name: def.name, geometry, bounds })
  }

  return {
    parts,
    volume: metrics.volume,
    watertight: metrics.watertight,
    triangles: triCount,
    bounds: metrics.bounds.clone(),
  }
}
