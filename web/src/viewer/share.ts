import { modes, type Pose, type SceneOptions } from './types'

export function shareView(slug: string, scene: SceneOptions, pose?: Pose) {
  const url = new URL('/models/' + slug, location.origin)
  if (pose) {
    const { mode, ortho, hidden, section } = scene
    url.hash = new URLSearchParams({ view: JSON.stringify({ pose, mode, ortho, hidden, section }) }).toString()
  }
  return url.href
}

export function readView(): { initial?: Pose; scene?: Partial<SceneOptions> } {
  try {
    const data = new URLSearchParams(location.hash.slice(1)).get('view')
    if (!data || data.length > 4096) return {}
    const { pose, mode, ortho, hidden, section } = JSON.parse(data)
    const vector = (v: unknown) => Array.isArray(v) && v.length === 3 &&
      v.every(x => Number.isFinite(x) && Math.abs(x) < 1e5)
    if (!vector(pose.position) || !vector(pose.target) || !Number.isFinite(pose.zoom) ||
      pose.zoom <= 0 || pose.zoom > 1000 || !modes.includes(mode) || typeof ortho !== 'boolean' ||
      !Array.isArray(hidden) || !hidden.every(x => typeof x === 'string')) return {}
    if (section && (!['x', 'y', 'z'].includes(section.axis) || !Number.isFinite(section.ratio) ||
      section.ratio < 0 || section.ratio > 1 || typeof section.flip !== 'boolean')) return {}
    return { initial: pose, scene: { mode, ortho, hidden, section: section || null } }
  } catch { return {} }
}
