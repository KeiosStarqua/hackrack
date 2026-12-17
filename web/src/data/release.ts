const REPO = 'KeiosStarqua/hackrack'
export const RELEASE_BASE = `https://github.com/${REPO}/releases/latest/download`

export const RELEASE_FILES: Record<string, string> = {
  'hackrack.stl': 'model/stl',
  'hackrack.step': 'model/step',
  'hackrack.3mf': 'model/3mf',
  'hackrack.sc': 'application/octet-stream',
}

export type ReleaseManifest = {
  files?: Record<string, { url: string; bytes: number }>
  [key: string]: unknown
}

export function rewriteManifest<T extends ReleaseManifest>(manifest: T) {
  for (const [ext, file] of Object.entries(manifest.files ?? {})) {
    if (RELEASE_FILES[`hackrack.${ext}`]) file.url = `/api/release/hackrack.${ext}`
  }
  return manifest
}
