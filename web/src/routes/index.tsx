import { Link, createFileRoute } from '@tanstack/react-router'
import { models } from '../data/models'

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'Open Models — 3D Model Showcase' },
      {
        name: 'description',
        content:
          'Browse 3D-printable CAD models with interactive viewers, parametric specs, and STL / STEP downloads.',
      },
    ],
  }),
  component: CatalogPage,
})

function CatalogPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
      <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-accent-2">
            CAD publishing · 3D showcase
          </p>
          <h1 className="mt-4 max-w-xl text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
            Models built to be printed, inspected, and remixed.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-muted sm:text-lg">
            Interactive previews, named parametric dimensions, and
            manufacturing-ready downloads. The first release is the Hackathon
            Medal Rack.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/models/$slug"
              params={{ slug: 'hackathon-rack' }}
              className="inline-flex items-center justify-center rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(59,130,246,0.3)] transition hover:bg-accent-2"
            >
              Open 3D showcase
            </Link>
            <a
              href="/hackrack.stl"
              download
              className="inline-flex items-center justify-center rounded-xl border border-line bg-panel px-5 py-3 text-sm font-semibold text-ink transition hover:border-accent/50 hover:bg-panel-2"
            >
              Download STL
            </a>
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-line bg-panel shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
          <img
            src="/hackathon-rack.jpg"
            alt="Concept render of the Hackathon Medal Rack"
            className="block aspect-square w-full object-cover"
          />
          <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-4">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
              Featured model
            </span>
            <strong className="text-sm font-semibold">Hackathon Medal Rack</strong>
          </div>
        </div>
      </section>

      <section className="mt-20">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-accent-2">
            Catalog
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Published models
          </h2>
        </div>

        <div className="mt-6 grid gap-6">
          {models.map((model) => (
            <article
              key={model.slug}
              className="grid overflow-hidden rounded-3xl border border-line bg-panel lg:grid-cols-[320px_minmax(0,1fr)]"
            >
              <div className="border-b border-line bg-panel-2 lg:border-b-0 lg:border-r">
                <img
                  src={model.referenceImage}
                  alt={model.name}
                  className="block h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col justify-center p-6 sm:p-8">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-2">
                  {model.kicker}
                </p>
                <h3 className="mt-2 text-2xl font-bold tracking-tight">
                  {model.name}
                </h3>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
                  {model.summary}
                </p>

                <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
                  {model.stats.slice(0, 3).map((stat) => (
                    <div key={stat.label}>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                        {stat.label}
                      </dt>
                      <dd className="mt-1 text-sm font-semibold">{stat.value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-6">
                  <Link
                    to="/models/$slug"
                    params={{ slug: model.slug }}
                    className="inline-flex items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-2"
                  >
                    View model
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
