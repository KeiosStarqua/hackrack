import { createFileRoute } from '@tanstack/react-router'
import { ModelViewer } from '../components/ModelViewer'
import { models } from '../data/models'

export const Route = createFileRoute('/')({
  head: () => ({ meta: [{ title: 'HackRack — 3D Model Showcase' }] }),
  component: () => <ModelViewer model={models[0]} />,
})
