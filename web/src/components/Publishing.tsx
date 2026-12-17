import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Box, Check, Copy, Download, Presentation } from 'lucide-react'
import { models, type CatalogModel, type ShowcaseModel } from '../data/models'
import { shareView } from '../viewer/share'
import type { ModelMesh } from '../viewer/types'
import { dimensions, Parameters } from './Inspection'
import type { Tools } from './Tools'

const formats: Record<string, string> = {
  stl: '3D printing', step: 'CAD exchange', sc: 'SolidCraft source', '3mf': 'Print package',
}
export function DownloadMenu({ model }: { model: ShowcaseModel }) {
  return <>
    <p>Model units · {model.cad.units}</p>
    {Object.entries(model.cad.files).map(([format, file]) =>
      <a key={format} className="file row" href={file.url} download>
        <strong>{format.toUpperCase()}</strong><span>{formats[format]}</span>
        <small className="end">{Math.ceil(file.bytes / 1024)} KB</small><Download/>
      </a>)}
  </>
}

export function ModelInformation({ model, mesh }: { model: ShowcaseModel; mesh: ModelMesh | null }) {
  const { cad } = model
  return <>
    <strong>{model.name}</strong>
    <p>{model.description}</p>
    <dl>
      <div><dt>Collection</dt><dd>{model.collection}</dd></div>
      <div><dt>CAD bodies</dt><dd>{cad.bodies.length}</dd></div>
      <div><dt>License</dt><dd>{model.license ?? 'Not specified'}</dd></div>
      {cad.version && <div><dt>Version</dt><dd>{cad.version}</dd></div>}
      {cad.validation && <div><dt>Validation</dt><dd>{cad.validation.passed}/{cad.validation.total} checks passed</dd></div>}
      {cad.buildDate && <div><dt>Built</dt><dd>{cad.buildDate.slice(0, 10)}</dd></div>}
    </dl>
    {mesh && <>
      <h3>Print inspection</h3>
      <dl>
        <div><dt>Mesh bounds</dt><dd>≈ {dimensions(mesh.bounds)}</dd></div>
         {cad.groups && <>
          <div><dt>Closed CAD bodies</dt><dd>{cad.groups.filter(group => group.closed).length} / {cad.groups.length}</dd></div>
          <div><dt>CAD volume</dt><dd>{(cad.groups.reduce((total, group) => total + group.volume, 0) / 1000).toFixed(2)} cm³</dd></div>
        </>}
        <div><dt>Triangles</dt><dd>{mesh.triangles.toLocaleString('en-US')}</dd></div>
        <div><dt>Edge check</dt><dd>{mesh.watertight ? 'Watertight' : 'Open or non-manifold'}</dd></div>
        {mesh.watertight && <div><dt>Mesh volume</dt><dd>≈ {(mesh.volume / 1000).toFixed(2)} cm³</dd></div>}
      </dl>
      {model.printNotes && <p>{model.printNotes}</p>}
    </>}
    <Parameters parameters={cad.parameters}/>
    <details><summary>Version history</summary>
      {model.history.map(({ revision, note }) => <p key={revision}><code>{revision}</code> · {note}</p>)}
    </details>
  </>
}

export function Catalog({ model, close }: { model: CatalogModel; close: () => void }) {
  return models.map(item =>
    <Link key={item.slug} to="/models/$slug" params={{ slug: item.slug }} onClick={close} className="row">
      <Box/><span>{item.name}<small>{item.collection}</small></span>
      {model.slug === item.slug && <Check className="end"/>}
    </Link>)
}

export function DisplaySettings({ tools, present }: { tools: Tools; present: () => void }) {
  const options = { light: 'Light background', grid: 'Floor grid', rotate: 'Auto-rotate', bounds: 'Bounding box' }
  return <>
    {(Object.keys(options) as (keyof typeof options)[]).map(key =>
      <label key={key} className="spread">{options[key]}
        <input type="checkbox" role="switch" checked={tools.scene[key]}
          onChange={() => tools.change({ [key]: !tools.scene[key] })}/>
      </label>)}
    <button className="row" onClick={present}><Presentation/>Presentation mode<kbd aria-hidden className="end">P</kbd></button>
  </>
}

export function Share({ tools, model }: { tools: Tools; model: ShowcaseModel }) {
  const [current, setCurrent] = useState(true)
  const [status, setStatus] = useState('')
  const url = () => shareView(model.slug, tools.scene, current ? tools.camera.current?.pose() : undefined)
  return <>
    <label><input type="checkbox" checked={current} onChange={() => {
      setCurrent(!current); setStatus('')
    }}/>Include current view</label>
    <p>{current ? 'Share the camera, render mode, section and visible parts.' : 'Open the model in its default view.'}</p>
    {status.startsWith('http') && <input aria-label="Share link" readOnly onFocus={e => e.target.select()} value={status}/>}
    <button className="primary" onClick={async () => {
      const link = url()
      try { await navigator.clipboard.writeText(link); setStatus('Copied') }
      catch { setStatus(link) }
    }}>{status === 'Copied' ? <><Check/>Link copied</> : <><Copy/>Copy link</>}</button>
  </>
}
