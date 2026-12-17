import { createFileRoute } from '@tanstack/react-router'
import { RELEASE_BASE, RELEASE_FILES } from '../../../data/release'

export const Route = createFileRoute('/api/release/$file')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const file = params.file
        const type = RELEASE_FILES[file]
        if (!type) return new Response('Not found', { status: 404 })
        const response = await fetch(`${RELEASE_BASE}/${file}`)
        if (!response.ok) return new Response('Release asset not found', { status: response.status })
        const headers = new Headers({
          'content-type': type,
          'content-disposition': `attachment; filename="${file}"`,
          'cache-control': 'public, max-age=300',
        })
        const length = response.headers.get('content-length')
        if (length) headers.set('content-length', length)
        return new Response(response.body, { status: 200, headers })
      },
    },
  },
})
