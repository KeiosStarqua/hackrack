import type { BodyGroup } from '../viewer/types'
import rack from './hackrack.json'

export type CadMetadata = {
  units: string
  parameters: Record<string, string>
  bodies: string[]
  groups?: BodyGroup[]
  revision?: string
  version?: string
  buildDate?: string
  validation?: { total: number; passed: number; failed: number }
  files: Record<string, { url: string; bytes: number }>
}

export type ShowcaseModel = {
  slug: string
  name: string
  collection: string
  description: string
  history: { revision: string; note: string }[]
  license?: string
  printNotes?: string
  cad: CadMetadata
}

export type CatalogModel = Omit<ShowcaseModel, 'cad'> & {
  cad?: CadMetadata
  release?: boolean
}

export const models: CatalogModel[] = [{
  slug: 'hackathon-medal-rack',
  name: 'HackRack',
  collection: 'Hackathon Collection',
  description: 'Three rails with 21 integral hooks, a recessed panel, raised lettering and circuit traces.',
  history: [{ revision: 'latest', note: 'Loaded from the latest GitHub Release' }],
  printNotes: 'The 320 × 290 mm frame exceeds the 256 × 256 mm bed defined in the CAD file. Check the build area in your slicer.',
  release: true,
}, {
  slug: 'hackathon-rack',
  name: 'Medal Rack Classic',
  collection: 'Hackathon Collection',
  description: 'Wall-mounted display with a recessed panel, two mounting holes and 21 hooks on three rails.',
  history: [
    { revision: '576cded', note: 'Added STEP export' },
    { revision: '60f16c5', note: 'SolidCraft source and STL' },
  ],
  cad: rack,
}]

export const getModelBySlug = (slug: string) => models.find(model => model.slug === slug)
