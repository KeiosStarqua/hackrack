import { createFileRoute, notFound } from '@tanstack/react-router'
import { LoadReleaseModel } from '../../components/ModelViewer'
import { getModelBySlug } from '../../data/models'

export const Route = createFileRoute('/models/$slug')({
  loader: ({ params }) => {
    const model = getModelBySlug(params.slug)
    if (!model) throw notFound()
    return model
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.name === 'HackRack' ? 'HackRack — 3D Model Showcase' : `${loaderData?.name ?? 'Model'} — HackRack` },
      { name: 'description', content: loaderData?.description ?? '' },
    ],
  }),
  component: ModelPage,
})

function ModelPage() {
  const model = Route.useLoaderData()
  return <LoadReleaseModel key={model.slug} model={model} />
}
