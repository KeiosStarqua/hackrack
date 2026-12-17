import { Html, Line } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { EdgesGeometry, Line3, Vector3, type Plane } from 'three'
import type { Hit, Part, Pick } from './types'

export function inspect(event: ThreeEvent<MouseEvent>, part: Part, pick: Pick, plane?: Plane): Hit | null {
  const { point, delta } = event
  if (delta > 4 || event.button !== 0 || (plane && plane.distanceToPoint(point) < 0)) return null
  event.stopPropagation()
  const hit: Hit = { id: part.id, point: point.clone() }
  if (pick === 'Surface') return hit
  // Skip the triangulation diagonals of coplanar faces.
  const edges = new EdgesGeometry(part.geometry, 0.01)
  const vertices = edges.getAttribute('position')
  const line = new Line3()
  const candidate = new Vector3()
  let best = Infinity
  function consider(vertex: Vector3) {
    if (plane && plane.distanceToPoint(vertex) < 0) return
    const distance = vertex.distanceToSquared(point)
    if (distance >= best) return
    best = distance
    hit.point.copy(vertex)
    if (pick === 'Edge') hit.edge = [line.start.clone(), line.end.clone()]
  }
  for (let i = 0; i < vertices.count; i += 2) {
    line.start.fromBufferAttribute(vertices, i)
    line.end.fromBufferAttribute(vertices, i + 1)
    if (pick === 'Edge') consider(line.closestPointToPoint(point, true, candidate))
    else { consider(line.start); consider(line.end) }
  }
  edges.dispose()
  return Number.isFinite(best) ? hit : null
}

export function MeasurementTool({ points }: { points: Hit[] }) {
  const [a, b] = points
  return <>
    {points.map(({ point, edge }, i) => <group key={i}>
      {edge && <Line points={edge} color="#61bdff" lineWidth={3} depthTest={false} renderOrder={8} />}
      <Html position={point} center style={{ pointerEvents: 'none' }} zIndexRange={[3, 1]}>
        <div className="pin" />
      </Html>
    </group>)}
    {a && b && <>
      <Line points={[a.point, b.point]} color="#267bff" lineWidth={2} depthTest={false} renderOrder={9}/>
      <Html center position={a.point.clone().lerp(b.point, 0.5)} style={{pointerEvents: 'none'}} zIndexRange={[4, 1]}>
        <span className="distance">≈ {a.point.distanceTo(b.point).toFixed(2)} mm</span>
      </Html>
    </>}
  </>
}
