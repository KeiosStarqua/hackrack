import type { Vector3 } from 'three'
import type { MeshPart, MeshSplit } from './mesh'

export type BodyGroup = {
  name: string
  triangles: number
  closed: boolean
  volume: number
  faces: number
  color: string
}
export type ModelMesh = MeshSplit
export type Part = MeshPart
export type Mode = 'Solid' | 'Wireframe' | 'Shaded + edges' | 'Transparent'
export const modes: Mode[] = ['Solid', 'Wireframe', 'Shaded + edges', 'Transparent']
export type Nav = 'Orbit' | 'Pan' | 'Zoom'
export type Pick = 'Surface' | 'Edge' | 'Vertex'
export type Axis = 'x' | 'y' | 'z'
export type Section = { axis: Axis; ratio: number; flip: boolean }
export type View = 'Front' | 'Back' | 'Top' | 'Bottom' | 'Left' | 'Right' | 'Isometric'
export type Command = View | 'Fit' | 'Reset'
export type Pose = { position: number[]; target: number[]; zoom: number }
export type CameraAPI = {
  go: (command: Command) => void
  pose: () => Pose
  zoom: (factor: number) => void
}
export type Hit = { point: Vector3; edge?: [Vector3, Vector3]; id: string }
export type SceneOptions = {
  mode: Mode
  ortho: boolean
  rotate: boolean
  grid: boolean
  light: boolean
  nav: Nav
  selection: string | null
  hidden: string[]
  section: Section | null
  measure: boolean
  pick: Pick
  points: Hit[]
  bounds: boolean
  present: boolean
}
export const defaults: SceneOptions = {
  mode: 'Solid', ortho: false, rotate: false, grid: true, light: false,
  nav: 'Orbit', selection: null, hidden: [], section: null, measure: false,
  pick: 'Surface', points: [], bounds: false, present: false,
}
export type Actions = {
  scene: SceneOptions
  change: (patch: Partial<SceneOptions>) => void
  mesh: ModelMesh | null
}
export type ViewportProps = {
  groups?: BodyGroup[]
  url: string
  parameters: Record<string, string>
  scene: SceneOptions
  camera: React.RefObject<CameraAPI | null>
  orientation: React.RefObject<HTMLDivElement | null>
  initial?: Pose
  loaded: (mesh: ModelMesh) => void
  hit: (hit: Hit | null) => void
}
