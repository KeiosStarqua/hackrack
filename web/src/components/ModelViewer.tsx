import { Canvas } from '@react-three/fiber'
import { ClientOnly } from './ClientOnly'
import { ViewerScene } from '../viewer/ViewerScene'
import { useViewerStore } from '../viewer/viewerStore'

export function ModelViewer({ url, title }: { url: string; title: string }) {
  const autoRotate = useViewerStore((state) => state.autoRotate)
  const wireframe = useViewerStore((state) => state.wireframe)
  const toggleAutoRotate = useViewerStore((state) => state.toggleAutoRotate)
  const toggleWireframe = useViewerStore((state) => state.toggleWireframe)
  const requestReset = useViewerStore((state) => state.requestReset)

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-panel">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
          3D Viewer
        </span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              autoRotate
                ? 'border-accent/60 bg-accent/20 text-ink'
                : 'border-line bg-panel-2 text-muted hover:text-ink'
            }`}
            aria-pressed={autoRotate}
            onClick={toggleAutoRotate}
          >
            Auto-rotate
          </button>
          <button
            type="button"
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              wireframe
                ? 'border-accent/60 bg-accent/20 text-ink'
                : 'border-line bg-panel-2 text-muted hover:text-ink'
            }`}
            aria-pressed={wireframe}
            onClick={toggleWireframe}
          >
            Wireframe
          </button>
          <button
            type="button"
            className="rounded-lg border border-line bg-panel-2 px-3 py-1.5 text-xs font-medium text-muted transition hover:text-ink"
            onClick={requestReset}
          >
            Reset view
          </button>
        </div>
      </div>

      <div className="viewer-canvas-wrap">
        <ClientOnly
          fallback={<div className="viewer-status">Preparing 3D viewer…</div>}
        >
          {() => (
            <Canvas
              shadows
              dpr={[1, 2]}
              performance={{ min: 0.5 }}
              camera={{ fov: 35, near: 1, far: 3000, position: [220, 160, 520] }}
              gl={{
                antialias: true,
                alpha: true,
                powerPreference: 'high-performance',
              }}
              aria-label={`Interactive 3D viewer for ${title}`}
            >
              <ViewerScene url={url} />
            </Canvas>
          )}
        </ClientOnly>
      </div>

      <p className="border-t border-line px-4 py-3 text-center font-mono text-[11px] text-muted">
        Drag to orbit · Scroll to zoom · Right-drag to pan
      </p>
    </div>
  )
}
