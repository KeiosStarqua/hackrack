import { Canvas } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { ModelScene } from './ModelScene'
import { splitMesh } from './mesh'
import type { ModelMesh, ViewportProps } from './types'

export default function ModelViewport(props: ViewportProps) {
  const { url, parameters, groups, loaded, hit } = props
  const [model, setModel] = useState<ModelMesh>()
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let cancelled = false
    let result: ModelMesh | undefined
    const loader = new STLLoader()
    loader.load(url, source => {
      try {
        if (cancelled) return
        if (!source.getAttribute('position')?.count) throw new Error('Empty STL')
        result = splitMesh(source, Object.fromEntries(Object.entries(parameters).map(([k,v]) => [k, parseFloat(v)])), groups)
        if (!Number.isFinite(result.bounds.max.x)) throw new Error('Invalid STL')
        loaded(result)
        setModel(result)
      } catch { setError(true) }
      finally { source.dispose() }
    }, e => {
      if (e.total && !cancelled) setProgress(Math.min(100, Math.round(e.loaded / e.total * 100)))
    }, () => { if (!cancelled) setError(true) })
    return () => {
      cancelled = true
      result?.parts.forEach(part => part.geometry.dispose())
    }
  }, [url, parameters, groups, loaded, attempt])
  if (error) return <div className="status" role="alert">Couldn’t load the STL file.
    <button onClick={() => { setProgress(0); setError(false); setAttempt(n => n + 1) }}>Try again</button>
  </div>
  if (!model) return <div className="status" role="status">Loading geometry · {progress}%</div>
  return <Canvas frameloop="demand" shadows="percentage" dpr={[1, 2]} gl={{ antialias: true, alpha: true }}
    onCreated={({gl}) => { gl.localClippingEnabled = true }}
    onPointerMissed={() => hit(null)} aria-label="Interactive 3D model"
    fallback={<div className="status">WebGL 2 is unavailable. Enable hardware acceleration or download the model.</div>}>
    <ModelScene {...props} model={model} />
  </Canvas>
}
