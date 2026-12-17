import { createFileRoute } from '@tanstack/react-router'
import { RELEASE_BASE, rewriteManifest, type ReleaseManifest } from '../../../data/release'

export const Route = createFileRoute('/api/release/manifest')({
  server: {
    handlers: {
      GET: async () => {
        const response = await fetch(`${RELEASE_BASE}/rack.json`, { headers: { accept: 'application/json' } })
        if (!response.ok) {
          return Response.json({ error: 'No model release is published yet.' }, { status: response.status })
        }
        return Response.json(rewriteManifest(await response.json() as ReleaseManifest), {
          headers: { 'cache-control': 'public, max-age=300' },
        })
      },
    },
  },
})
