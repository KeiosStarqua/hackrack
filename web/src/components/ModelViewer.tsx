import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ChevronDown, ChevronUp, Download, Info, LayoutGrid, Maximize, Minimize,
  Printer, Share2, SlidersHorizontal,
} from 'lucide-react'
import type { CadMetadata, CatalogModel, ShowcaseModel } from '../data/models'
import { defaults, type CameraAPI, type Hit, type ModelMesh, type Pose, type SceneOptions } from '../viewer/types'
import { readView } from '../viewer/share'
import { CameraMenu, FloatingToolbar, PanelFrame, Tool, ViewCube, type Panel, type Tools } from './Tools'
import { Catalog, DisplaySettings, DownloadMenu, ModelInformation, Share } from './Publishing'
import { MeasurePanel, ModelHierarchy, SectionTool } from './Inspection'

const ModelViewport = lazy(() => import('../viewer/ModelViewport'))

class ViewportBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed ? <div className="status" role="alert">
      The 3D viewer couldn’t start. Check WebGL support or download the model.
      <button onClick={() => location.reload()}>Reload</button>
    </div> : this.props.children
  }
}

function Logo() {
  return <div className="brand">
    <svg width="33" height="36" viewBox="0 0 34 36" fill="currentColor" aria-hidden>
      <path fill="#78b4ff" d="M1 9 17 0l16 9-6 3.4L17 6.8 7 12.4Z"/>
      <path fill="#458fff" d="M1 12.2 7 15.6v8l8.6 4.9v6.9L1 27Z"/>
      <path fill="#2970ff" d="M33 12.2 27 15.6v8l-8.6 4.9v6.9L33 27Z"/>
      <path d="m10 17 7-4 7 4v4l-7 4-7-4Z"/>
    </svg>HackRack
  </div>
}

export function LoadReleaseModel({ model }: { model: CatalogModel }) {
  const [loaded, setLoaded] = useState<ShowcaseModel | null>(() =>
    model.cad ? model as ShowcaseModel : null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (model.cad) return
    let cancelled = false
    fetch('/api/release/manifest')
      .then(async response => {
        if (!response.ok) {
          const body = await response.json().catch(() => ({})) as { error?: string }
          throw new Error(body.error || 'Could not load the latest model release.')
        }
        return await response.json() as CadMetadata
      })
      .then(cad => { if (!cancelled) setLoaded({ ...model, cad }) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load the latest model release.') })
    return () => { cancelled = true }
  }, [model])
  if (!loaded) {
    return <main className="stage"><div role="status" className="status">{error || 'Loading latest model release…'}</div></main>
  }
  return <ModelViewer model={loaded} />
}

export function ModelViewer({ model }: { model: ShowcaseModel }) {
  const [scene, setScene] = useState(defaults)
  const [mesh, loaded] = useState<ModelMesh | null>(null)
  const [initial, setInitial] = useState<Pose>()
  const [ready, setReady] = useState(false)
  const [panel, setPanel] = useState<Panel>(null)
  const [full, setFull] = useState(false)
  const [message, setMessage] = useState('')
  const camera = useRef<CameraAPI>(null)
  const orientation = useRef<HTMLDivElement>(null)
  const change = (patch: Partial<SceneOptions>) => setScene(s => ({ ...s, ...patch }))
  useEffect(() => {
    const view = readView()
    if (view.scene) change(view.scene)
    setInitial(view.initial)
    setReady(true)
    function sync() { setFull(!!document.fullscreenElement) }
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  function open(next: Panel) {
    if (next === panel) next = null
    if (panel === 'Measure') change({ points: [], measure: false })
    if (panel === 'Section analysis' && next !== 'Share') change({ section: null })
    if (panel === 'Share' && scene.section && next === null) next = 'Section analysis'
    if (panel === 'Inspect' && !next) change({ selection: null })
    if (next === 'Measure') change({ measure: true, selection: null, nav: 'Orbit' })
    if (next === 'Section analysis' && !scene.section)
      change({ section: { axis: 'x', ratio: 0.5, flip: false } })
    if (next === 'Share') change({ rotate: false })
    setPanel(next)
  }
  function present() {
    setPanel(null)
    change({ present: !scene.present, points: [], measure: false })
  }
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return
      if (event.key === 'Escape') {
        if (scene.present) present()
        else if (panel) open(null)
        else change({ selection: null, section: null, hidden: [] })
      }
      if (event.key.toLowerCase() === 'p') present()
      if (event.key.toLowerCase() === 'f') camera.current?.go('Fit')
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  })
  function hit(value: Hit | null) {
    if (scene.present) return
    if (scene.measure) {
      if (value) change({ points: scene.points.length === 1 ? [...scene.points, value] : [value] })
      return
    }
    if (panel && !['Inspect', 'Section analysis', 'Model explorer'].includes(panel)) {
      open(null)
      return
    }
    change({ selection: value?.id ?? null })
    if (!panel || panel === 'Inspect') setPanel(value ? 'Inspect' : null)
  }
  const tools: Tools = {
    scene, mesh, change, camera, panel, open,
    isolate: id => change({ selection: id, hidden: mesh?.parts.filter(p => p.id !== id).map(p => p.id) ?? [], points: [] }),
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      setMessage('Fullscreen is unavailable in this browser.')
      window.setTimeout(() => setMessage(''), 3200)
    }
  }
  const loading = <div role="status" className="status">Loading 3D viewer…</div>
  return <main className={'stage' + (scene.light ? ' light' : '') + (scene.present ? ' presenting' : '')}
    ref={orientation} data-nav={scene.nav} data-measure={scene.measure}>
    <div className="surface" onDoubleClick={() => { if (!scene.measure) camera.current?.go('Fit') }}>
      <ViewportBoundary><Suspense fallback={loading}>
        {ready ? <ModelViewport url={model.cad.files.stl.url} parameters={model.cad.parameters} groups={model.cad.groups}
          {...{ scene, camera, orientation, initial, loaded, hit }}/> : loading}
      </Suspense></ViewportBoundary>
    </div>
    {scene.present ? <button className="restore tray" onClick={present} aria-label="Exit presentation"><Minimize/>Exit presentation</button> :
      <>
        <header className="mast">
          <Logo/><i/>
          <button className="browse" aria-label="Explore models" onClick={() => open('Explore models')}>
            <LayoutGrid/><span>Explore models</span><ChevronDown className="caret"/>
          </button>
          <a className="browse github" href="https://github.com/KeiosStarqua/hackrack" target="_blank"
            rel="noopener noreferrer" aria-label="GitHub repository" title="GitHub repository">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.1 18.3 4.4 18.3 4.4c.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z"/>
            </svg>
          </a>
        </header>
        <div className="title">
          <h1>{model.name}</h1>
          <div><Printer/>3D printable <span className="collection">{model.collection}</span></div>
        </div>
        <div className="utilities">
          <button className="share tray" onClick={() => open('Share')} aria-label="Share"><Share2/><span>Share</span></button>
          <div className="tray">
            <Tool label="Model information" active={panel === 'Model information'} run={() => open('Model information')}><Info/></Tool>
            <Tool label="Display settings" active={panel === 'Display settings'} run={() => open('Display settings')}><SlidersHorizontal/></Tool>
            <Tool label={full ? 'Exit fullscreen' : 'Fullscreen'} run={fullscreen}>{full ? <Minimize/> : <Maximize/>}</Tool>
          </div>
        </div>
        <ViewCube {...tools}/>
        <FloatingToolbar {...tools}/>
        <svg className="axes" viewBox="-45 -45 90 90" role="img" aria-label="Model axes">
          {['X', 'Y', 'Z'].map(axis => <g key={axis}>
            <line data-axis={axis} stroke="currentColor" strokeWidth="1.5"/>
            <text textAnchor="middle" dominantBaseline="central" fill="currentColor">{axis}</text>
          </g>)}
          <circle r="3.4" fill="var(--text)" />
        </svg>
        <div className="scale" title="Approximate scale at the camera target"><span data-scale/><div/></div>
        <button className="primary download-btn" aria-label="Download model" onClick={() => open('Download model')}>
          <Download/><span>Download model</span>{panel === 'Download model' ? <ChevronDown className="caret"/> : <ChevronUp className="caret"/>}
        </button>
        {panel && <PanelFrame key={panel} name={panel} close={() => open(null)}>
          {panel === 'Explore models' ? <Catalog model={model} close={() => open(null)}/> :
            panel === 'Share' ? <Share tools={tools} model={model}/> :
            panel === 'Model information' ? <ModelInformation model={model} mesh={mesh}/> :
            panel === 'Display settings' ? <DisplaySettings tools={tools} present={present}/> :
            panel === 'Download model' ? <DownloadMenu model={model}/> :
            panel === 'Model explorer' || panel === 'Inspect' ? <ModelHierarchy tools={tools} parameters={model.cad.parameters}/> :
            panel === 'Measure' ? <MeasurePanel {...tools}/> :
            panel === 'Section analysis' ? <SectionTool {...tools}/> :
            <CameraMenu {...tools}/>}
        </PanelFrame>}
        {message && <div className="status">{message}</div>}
      </>}
  </main>
}
