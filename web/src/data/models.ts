export type ModelParameter = {
  name: string
  label: string
  value: string
}

export type ParameterGroup = {
  group: string
  items: Array<ModelParameter>
}

export type ModelDownload = {
  label: string
  format: string
  href: string
  size: string
  description: string
}

export type ShowcaseModel = {
  slug: string
  name: string
  kicker: string
  tagline: string
  summary: string
  referenceImage: string
  referenceCaption: string
  stlUrl: string
  stats: Array<{ label: string; value: string }>
  features: Array<{ title: string; description: string }>
  parameters: Array<ParameterGroup>
  downloads: Array<ModelDownload>
}

const hackathonRack: ShowcaseModel = {
  slug: 'hackathon-rack',
  name: 'Hackathon Medal Rack',
  kicker: '3D-printable · Parametric · SolidCraft',
  tagline: 'A wall-mounted rack for hackathon medals, lanyards, and badges.',
  summary:
    'A 240 × 240 mm wall plate with a recessed panel pocket, three rails, and 21 hooks. Built as a fully parametric SolidCraft model and exported for printing and CAD import.',
  referenceImage: '/hackathon-rack.jpg',
  referenceCaption: 'Concept reference — dark graphite body with electric blue accents.',
  stlUrl: '/hackrack.stl',
  stats: [
    { label: 'Footprint', value: '240 × 240 mm' },
    { label: 'Depth', value: '31 mm' },
    { label: 'Hooks', value: '21 (7 × 3 rails)' },
    { label: 'Mesh', value: '10,336 triangles' },
  ],
  features: [
    {
      title: 'Panel pocket',
      description:
        'A 180 × 52 mm recess holds an event plaque, label, or colour insert flush with the back plate.',
    },
    {
      title: 'Triple hook rails',
      description:
        'Three 200 mm rails carry seven 10 mm hooks each, spaced 26 mm apart with an 18 mm reach.',
    },
    {
      title: 'Wall mounting',
      description:
        'Two 5.5 mm through-holes sit 18 mm from the sides and 16 mm from the top edge for clean mounting.',
    },
    {
      title: 'Parametric source',
      description:
        'Every dimension is a named parameter in hackrack.sc, so the rack can be resized without redrawing it.',
    },
  ],
  parameters: [
    {
      group: 'Back plate & panel',
      items: [
        { name: 'W', label: 'Width', value: '240 mm' },
        { name: 'H', label: 'Height', value: '240 mm' },
        { name: 'T', label: 'Plate thickness', value: '8 mm' },
        { name: 'panel_w', label: 'Panel width', value: '180 mm' },
        { name: 'panel_h', label: 'Panel height', value: '52 mm' },
        { name: 'panel_y', label: 'Panel offset Y', value: '40 mm' },
        { name: 'panel_depth', label: 'Panel depth', value: '2.5 mm' },
        { name: 'mount_inset_x', label: 'Mount hole inset X', value: '18 mm' },
        { name: 'mount_inset_y', label: 'Mount hole inset Y', value: '16 mm' },
        { name: 'mount_d', label: 'Mount hole diameter', value: '5.5 mm' },
      ],
    },
    {
      group: 'Rails',
      items: [
        { name: 'rail_w', label: 'Rail width', value: '200 mm' },
        { name: 'rail_h', label: 'Rail height', value: '14 mm' },
        { name: 'rail_d', label: 'Rail depth', value: '6 mm' },
        { name: 'rail_y_top', label: 'Top rail offset Y', value: '0 mm' },
        { name: 'rail_spacing', label: 'Rail spacing', value: '48 mm' },
      ],
    },
    {
      group: 'Hooks',
      items: [
        { name: 'hook_count', label: 'Hooks per rail', value: '7' },
        { name: 'hook_spacing', label: 'Hook spacing', value: '26 mm' },
        { name: 'hook_w', label: 'Hook width', value: '10 mm' },
        { name: 'hook_reach', label: 'Hook reach', value: '18 mm' },
        { name: 'shelf_t', label: 'Shelf thickness', value: '4 mm' },
        { name: 'lip_h', label: 'Lip height', value: '14 mm' },
        { name: 'lip_t', label: 'Lip thickness', value: '4 mm' },
        { name: 'emb', label: 'Embed', value: '2 mm' },
      ],
    },
  ],
  downloads: [
    {
      label: 'Download STL',
      format: 'STL',
      href: '/hackrack.stl',
      size: '505 KB',
      description: 'Ready to slice and 3D print.',
    },
    {
      label: 'Download STEP',
      format: 'STEP',
      href: '/hackrack.step',
      size: '295 KB',
      description: 'Engineering exchange for CAD import.',
    },
    {
      label: 'Download CAD source',
      format: 'SC',
      href: '/hackrack.sc',
      size: '172 KB',
      description: 'Parametric SolidCraft model with all 23 parameters.',
    },
  ],
}

export const models: Array<ShowcaseModel> = [hackathonRack]

export function getModelBySlug(slug: string): ShowcaseModel | undefined {
  return models.find((model) => model.slug === slug)
}
