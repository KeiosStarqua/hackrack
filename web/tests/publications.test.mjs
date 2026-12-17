import { test, expect } from 'bun:test'
import { Vector3 } from 'three'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { models } from '../src/data/models'
import { splitMesh } from '../src/viewer/mesh'
import { defaults } from '../src/viewer/types'
import { readView, shareView } from '../src/viewer/share'

for (const { slug, cad } of models) {
  test(slug + ' matches its exports and retains every triangle', async () => {
    for (const file of Object.values(cad.files))
      expect(Bun.file('public' + file.url).size).toEqual(file.bytes)
    const stl = await Bun.file('public' + cad.files.stl.url).arrayBuffer()
    const source = new STLLoader().parse(stl)
    const params = Object.fromEntries(Object.entries(cad.parameters).map(([k,v]) => [k,parseFloat(v)]))
    const mesh = splitMesh(source, params, cad.groups)
    expect(mesh.parts.reduce((n,p) => n + p.geometry.attributes.position.count, 0))
      .toEqual(source.attributes.position.count)
    expect(mesh.watertight).toBe(true)
    expect(mesh.bounds.getSize(new Vector3()).toArray()).toEqual(cad.groups ? [320,290,30] : [240,240,31])
    if (cad.groups) {
      expect(mesh.parts.map(p => p.id)).toEqual(cad.bodies)
      const cadVolume = cad.groups.reduce((n,g) => n + g.volume, 0)
      expect(Math.abs(mesh.volume - cadVolume) / cadVolume).toBeLessThan(.001)
      expect(() => splitMesh(source, params, cad.groups.slice(1))).toThrow()
    } else {
      expect(mesh.parts.filter(p => p.id.startsWith('hook-'))).toHaveLength(21)
    }
    source.dispose()
    for (const part of mesh.parts) part.geometry.dispose()
  })
}

test('view links round-trip and tolerate invalid input', () => {
  globalThis.location = new URL('https://example.org/')
  const scene = { mode: 'Shaded + edges', ortho: true, hidden: ['Frame'],
    section: { axis: 'z', ratio: .2, flip: true } }
  const initial = { position: [0, 2, 600], target: [0, 0, 15], zoom: 2.3 }
  location.href = shareView(models[0].slug, { ...defaults, ...scene }, initial)
  expect(readView()).toEqual({ initial, scene })
  location.hash = '#view=%7B'
  expect(readView()).toEqual({})
  delete globalThis.location
})
