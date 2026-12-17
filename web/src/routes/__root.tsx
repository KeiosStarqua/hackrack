import {
  HeadContent,
  Link,
  Scripts,
  createRootRoute,
} from '@tanstack/react-router'

import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Open Models — 3D Model Showcase' },
      {
        name: 'description',
        content:
          'A CAD publishing showcase for 3D-printable models, starting with the Hackathon Medal Rack.',
      },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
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
        <div className="flex min-h-screen flex-col">
          <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-md">
            <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
              <Link to="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
                <span
                  className="h-3 w-3 rounded-sm bg-accent shadow-[0_0_18px_rgba(59,130,246,0.8)]"
                  aria-hidden="true"
                />
                Open Models
              </Link>
              <nav className="flex items-center gap-5 text-sm text-muted" aria-label="Primary">
                <Link to="/" activeOptions={{ exact: true }} className="transition hover:text-ink">
                  Catalog
                </Link>
                <Link
                  to="/models/$slug"
                  params={{ slug: 'hackathon-rack' }}
                  className="transition hover:text-ink"
                >
                  Hackathon Rack
                </Link>
              </nav>
            </div>
          </header>

          <main className="flex-1">{children}</main>

          <footer className="border-t border-line px-5 py-6 sm:px-8">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
              <span>Open Models — CAD publishing showcase</span>
              <span>Built with TanStack Start · React Three Fiber</span>
            </div>
          </footer>
        </div>
        <Scripts />
      </body>
    </html>
  )
}
