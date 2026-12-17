import {
  HeadContent,
  Scripts,
  createRootRoute,
} from '@tanstack/react-router'

import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'HackRack — 3D Model Showcase' },
      {
        name: 'description',
        content:
          'A CAD publishing showcase for HackRack, a 3D-printable hackathon medal display rack.',
      },
    ],
    links: [{ rel: 'stylesheet', href: appCss }, { rel: 'icon', href: '/hackrack.svg' }],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
