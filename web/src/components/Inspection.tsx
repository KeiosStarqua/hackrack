import { Box, Eye, EyeOff, Focus, FlipHorizontal, RotateCcw } from 'lucide-react'
import type { Box3 } from 'three'
import type { Axis, Part, Pick } from '../viewer/types'
import type { Tools } from './Tools'

export function dimensions(b: Box3) {
  return (['x','y','z'] as const).map(axis => +(b.max[axis] - b.min[axis]).toFixed(2)).join(' × ') + ' mm'
}

export function ModelHierarchy({ tools, parameters }: { tools: Tools; parameters: Record<string, string> }) {
  const { scene, mesh, change, isolate, panel, open } = tools
  const { hidden, selection } = scene
  const selected = mesh?.parts.find(p => p.id === selection)
  function show(part: Part) {
    const { id, name } = part
    const off = hidden.includes(id)
    return <div key={id} className={'item' + (id === selection ? ' chosen' : '')}>
      <button className="row" onClick={() => change({
        selection: id, hidden: hidden.filter(i => i !== id),
      })}><Box/>{name}</button>
      <button className="icon" aria-label={'Isolate ' + name} title="Isolate" onClick={() => isolate(id)}><Focus/></button>
      <button className="icon" aria-label={(off ? 'Show ' : 'Hide ') + name} title={off ? 'Show' : 'Hide'}
        onClick={() => change({
          hidden: off ? hidden.filter(i => i !== id) : [...hidden, id],
          selection: id === selection ? null : selection, points: [],
        })}>{off ? <EyeOff/> : <Eye/>}</button>
    </div>
  }
  return <>
    {selected && <div className="picked">
      <strong>{selected.name}</strong>
      {selected.body && <p>SolidCraft · {selected.body.faces} faces · {selected.body.closed ? 'Closed' : 'Open'}<br/>
        CAD volume {(selected.body.volume/1000).toFixed(2)} cm³</p>}
      <p>Mesh bounds ≈ {dimensions(selected.bounds)}</p>
      <div className="pair">
        <button onClick={() => isolate(selected.id)}><Focus/>Isolate</button>
        <button onClick={() => {
          change({ hidden: [...hidden, selected.id], selection: null })
          if (panel === 'Inspect') open('Model explorer')
        }}><EyeOff/>Hide</button>
      </div>
    </div>}
    <div className="spread">
      <label><input type="checkbox" checked={scene.bounds} onChange={() => change({ bounds: !scene.bounds })}/>Bounding box</label>
      <button className="link" onClick={() => change({ hidden: [], selection: null })}>Show all</button>
    </div>
    {panel === 'Inspect' ? <button className="row" onClick={() => open('Model explorer')}>Open model explorer</button> :
      <>
        <p>{mesh?.parts[0]?.body ? 'SolidCraft bodies' :
          'Surface groups from one fused body. Isolating a group shows its exterior mesh only.'}</p>
        {mesh?.parts.filter(p => !p.id.startsWith('hook')).map(show)}
        {[1, 2, 3].map(n => {
          const hooks = mesh?.parts.filter(p => p.id.startsWith('hook-' + n + '-'))
          return hooks?.length ? <details key={n}><summary>Rail {n} hooks ({hooks.length})</summary>{hooks.map(show)}</details> : null
        })}
        <Parameters parameters={parameters}/>
      </>}
  </>
}

export function Parameters({ parameters }: { parameters: Record<string,string> }) {
  return <details><summary>CAD parameters ({Object.keys(parameters).length})</summary>
    <dl>{Object.entries(parameters).map(([key, value]) =>
      <div key={key}><dt><code>{key}</code></dt><dd>{value}</dd></div>)}</dl>
  </details>
}

export function SectionTool({ scene, mesh, change }: Tools) {
  const section = scene.section
  if (!section || !mesh) return null
  const { axis, flip, ratio } = section
  const box = mesh.bounds
  const distance = box.min[axis] + ratio * (box.max[axis] - box.min[axis])
  return <>
    <div className="segments">{(['x', 'y', 'z'] as Axis[]).map(key =>
      <button key={key} aria-pressed={axis === key} onClick={() =>
        change({ section: { ...section, axis: key } })}>{key.toUpperCase()}</button>)}</div>
    <div className="spread">Plane position <output>{distance.toFixed(2)} mm</output></div>
    <input type="range" aria-label="Plane position" min={0} max={1} step="0.001" value={ratio}
      onChange={e => change({ section: { ...section, ratio: e.target.valueAsNumber } })}/>
    <div className="pair">
      <button onClick={() => change({ section: { ...section, flip: !flip } })}><FlipHorizontal/>Flip cut</button>
      <button onClick={() => change({ section: { ...section, ratio: 0.5 } })}><RotateCcw/>Center</button>
    </div>
  </>
}

export function MeasurePanel({ scene, change }: Tools) {
  const [a, b] = scene.points
  return <>
    <div className="segments">{(['Surface', 'Edge', 'Vertex'] as Pick[]).map(pick =>
      <button key={pick} aria-pressed={scene.pick === pick} onClick={() => change({ pick })}>{pick}</button>)}</div>
    <p className="how">{!a ? 'Pick a starting point.' : !b ? 'Pick the second point.' : 'Pick another point to start again.'}
      {' '}Distances are approximate, based on the STL mesh.</p>
    <dl>{scene.points.map(({ point }, i) => <div key={i}>
      <dt>{i ? 'B' : 'A'}</dt><dd>{point.toArray().map(n => n.toFixed(2)).join(', ')} mm</dd>
    </div>)}</dl>
    {b && <strong>Distance ≈ {a.point.distanceTo(b.point).toFixed(2)} mm</strong>}
    {a && <button className="row clear" onClick={() => change({ points: [] })}><RotateCcw/>Clear points</button>}
  </>
}
