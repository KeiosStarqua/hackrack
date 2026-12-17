import { createFileRoute } from '@tanstack/react-router'
import { LoadReleaseModel } from '../components/ModelViewer'
import { models } from '../data/models'

export const Route = createFileRoute('/')({
  head: () => ({ meta: [{ title: 'HackRack — 3D Model Showcase' }] }),
  component: () => <LoadReleaseModel model={models[0]} />,
})
