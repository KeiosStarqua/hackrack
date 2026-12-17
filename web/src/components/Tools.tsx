import type { ReactNode } from 'react'
import {
  Box, BoxSelect, Check, ChevronDown, Cuboid, Focus, Hand, Layers,
  Minus, MousePointer2, Orbit, Plus, RotateCcw, Ruler, Scan, ScanLine, Search, Triangle, X,
} from 'lucide-react'
import { modes, type Actions, type CameraAPI, type Mode, type View } from '../viewer/types'

export type Panel = 'Explore models' | 'Share' | 'Model information' | 'Display settings' |
  'Model explorer' | 'Measure' | 'Section analysis' | 'Inspect' | 'Download model' |
  'Render mode' | 'Projection' | 'Camera views' | 'Zoom' | null
export type Tools = Actions & {
  panel: Panel
  open: (panel: Panel) => void
  camera: React.RefObject<CameraAPI | null>
  isolate: (id: string) => void
}

export function Tool({ label, active, run, children, className = '' }: {
  label: string; active?: boolean; run: () => void; children: ReactNode; className?: string
}) {
  return <button className={'tool ' + className} aria-label={label} aria-pressed={active}
    data-tip={label} onClick={run}>{children}</button>
}

export function PanelFrame({ name, close, children }: {
  name: NonNullable<Panel>; close: () => void; children: ReactNode
}) {
  const anchor = ['Model explorer', 'Measure', 'Section analysis', 'Inspect'].includes(name) ? 'left'
    : name === 'Explore models' ? 'catalog' : name === 'Download model' ? 'download'
    : name === 'Camera views' ? 'views' : ['Render mode', 'Projection', 'Zoom'].includes(name) ? 'bottom' : 'right'
  return <section role="dialog" aria-label={name} data-panel={name} className={'panel tray ' + anchor}>
    <header><h2>{name}</h2><button className="icon" aria-label="Close panel" onClick={close}><X/></button></header>
    <div className="contents">{children}</div>
  </section>
}

const renderIcons = { Solid: Box, Wireframe: Triangle, 'Shaded + edges': Cuboid, Transparent: BoxSelect }
export function FloatingToolbar({ scene, panel, change, open, camera, isolate }: Tools) {
  const { nav, mode, ortho, selection, measure, hidden } = scene
  const Render = renderIcons[mode]
  function navigate(nav: 'Orbit' | 'Pan') {
    if (!measure && panel !== 'Section analysis') open(null)
    change({ nav })
  }
  const selected = !measure && panel !== 'Model explorer' && panel !== 'Section analysis'
  return <>
    <div className="vertical tray" role="toolbar" aria-label="Inspection">
      <Tool label="Select" active={selected} run={() => {
        open(null); change({ nav: 'Orbit', measure: false, points: [], selection: null })
      }}><MousePointer2/></Tool>
      <Tool label="Measure" active={measure} run={() => open('Measure')}><Ruler/></Tool>
      <Tool label="Section analysis" active={!!scene.section} run={() => open('Section analysis')}><ScanLine/></Tool>
      <i/>
      <Tool label="Model explorer" active={panel === 'Model explorer'} run={() => open('Model explorer')}><Layers/></Tool>
      <Tool label={hidden.length ? 'Show all' : 'Isolate component'} active={hidden.length > 0} run={() =>
        hidden.length ? change({ hidden: [] }) : selection ? isolate(selection) : open('Model explorer')
      }><Focus/></Tool>
    </div>
    <div className="dock tray" role="toolbar" aria-label="View controls">
      <Tool label="Orbit" active={nav === 'Orbit'} run={() => navigate('Orbit')}><Orbit/></Tool>
      <Tool label="Pan" active={nav === 'Pan'} run={() => navigate('Pan')}><Hand/></Tool>
      <Tool label="Zoom" active={nav === 'Zoom'} run={() => { open('Zoom'); change({ nav: 'Zoom' }) }}><Search/></Tool>
      <i/>
      <Tool label="Fit model" run={() => camera.current?.go('Fit')}><Scan/></Tool>
      <Tool label="Reset camera" run={() => { change({ rotate: false, nav: 'Orbit' }); camera.current?.go('Reset') }}><RotateCcw/></Tool>
      <i/>
      <Tool label="Render mode" active={panel === 'Render mode'} run={() => open('Render mode')} className="picker">
        <Render/><span>{mode}</span><ChevronDown className="caret"/>
      </Tool>
      <i/>
      <Tool label="Projection" active={panel === 'Projection'} run={() => open('Projection')} className="picker">
        {ortho ? <Box/> : <Cuboid/>}<span>{ortho ? 'Orthographic' : 'Perspective'}</span><ChevronDown className="caret"/>
      </Tool>
    </div>
  </>
}

export const viewNames: View[] = ['Front', 'Right', 'Top', 'Back', 'Left', 'Bottom', 'Isometric']
export function ViewCube({ camera, open, change }: Tools) {
  return <div className="orientation">
    <div className="cube">
      {viewNames.slice(0, 6).map(name => <button key={name} className={'face ' + name}
        aria-label={name + ' view'} onClick={() => { change({ rotate: false }); camera.current?.go(name) }}>{name}</button>)}
    </div>
    <button className="view-menu" aria-label="Camera views" onClick={() => open('Camera views')}><ChevronDown/></button>
  </div>
}

export function CameraMenu({ panel, scene, change, open, camera }: Tools) {
  if (panel === 'Zoom') return <div className="zoom">
    <Tool label="Zoom out" run={() => camera.current?.zoom(0.8)}><Minus/></Tool>
    <span>Zoom</span><Tool label="Zoom in" run={() => camera.current?.zoom(1.25)}><Plus/></Tool>
  </div>
  if (panel === 'Camera views') return viewNames.map(name =>
    <button key={name} className="row" onClick={() => {
      change({ rotate: false }); camera.current?.go(name); open(null)
    }}><Box/>{name}</button>)
  if (panel === 'Projection') return ['Perspective', 'Orthographic'].map((name, i) =>
    <button key={name} className="row" onClick={() => { change({ ortho: !!i }); open(null) }}>
      {i ? <Box/> : <Cuboid/>}{name}{scene.ortho === !!i && <Check className="end"/>}
    </button>)
  return modes.map((mode: Mode) => {
    const Icon = renderIcons[mode]
    return <button key={mode} className="row" onClick={() => { change({ mode }); open(null) }}>
      <Icon/>{mode}{scene.mode === mode && <Check className="end"/>}
    </button>
  })
}
