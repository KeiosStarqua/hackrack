import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { ModelViewer } from '../../components/ModelViewer'
import { getModelBySlug } from '../../data/models'

export const Route = createFileRoute('/models/$slug')({
  loader: ({ params }) => {
    const model = getModelBySlug(params.slug)
    if (!model) throw notFound()
    return model
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.name ?? 'Model'} — Open Models` },
      { name: 'description', content: loaderData?.summary ?? '' },
    ],
  }),
  component: ModelPage,
})

function ModelPage() {
  const model = Route.useLoaderData()

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-20 pt-8 sm:px-8">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-ink"
      >
        ← Back to catalog
      </Link>

      <header className="mt-6 max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-accent-2">
          {model.kicker}
        </p>
        <h1 className="mt-3 text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
          {model.name}
        </h1>
        <p className="mt-4 text-lg text-muted sm:text-xl">{model.tagline}</p>
        <p className="mt-3 text-sm leading-7 text-muted">{model.summary}</p>
      </header>

      <section className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <ModelViewer url={model.stlUrl} title={model.name} />

        <aside className="flex flex-col gap-4">
          <div className="rounded-2xl border border-line bg-panel p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
              At a glance
            </p>
            <dl className="mt-4 grid gap-3">
              {model.stats.map((stat) => (
                <div
                  key={stat.label}
                  className="flex items-baseline justify-between gap-4 border-b border-line/70 pb-3 last:border-0 last:pb-0"
                >
                  <dt className="text-xs text-muted">{stat.label}</dt>
                  <dd className="text-right text-sm font-semibold">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-2xl border border-line bg-panel p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
              Downloads
            </p>
            <div className="mt-4 flex flex-col gap-2">
              {model.downloads.map((download) => (
                <a
                  key={download.href}
                  href={download.href}
                  download
                  className="block rounded-xl border border-line bg-panel-2 px-4 py-3 transition hover:border-accent/60 hover:bg-accent/10"
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold">{download.label}</span>
                    <span className="font-mono text-[11px] text-muted">
                      {download.size}
                    </span>
                  </span>
                  <span className="mt-1 block text-xs text-muted">
                    {download.description}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </aside>
      </section>

      <section className="mt-16">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-accent-2">
          Design
        </p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          What makes it useful
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {model.features.map((feature) => (
            <article
              key={feature.title}
              className="rounded-2xl border border-line bg-panel p-5"
            >
              <h3 className="text-base font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-16 grid gap-8 lg:grid-cols-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-accent-2">
            Reference
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Concept image
          </h2>
          <figure className="mt-5 overflow-hidden rounded-2xl border border-line bg-panel">
            <img
              src={model.referenceImage}
              alt={`${model.name} concept reference`}
              className="block w-full"
            />
            <figcaption className="border-t border-line px-4 py-3 text-xs text-muted">
              {model.referenceCaption}
            </figcaption>
          </figure>
        </div>

        <div>
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-accent-2">
            Parameters
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Parametric dimensions
          </h2>
          <div className="mt-5 flex flex-col gap-4">
            {model.parameters.map((group) => (
              <div
                key={group.group}
                className="rounded-2xl border border-line bg-panel p-5"
              >
                <h3 className="text-sm font-semibold">{group.group}</h3>
                <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-baseline justify-between gap-3 border-b border-line/60 pb-2"
                    >
                      <dt className="text-xs text-muted">
                        <span className="font-mono text-[11px] text-ink/80">
                          {item.name}
                        </span>{' '}
                        {item.label}
                      </dt>
                      <dd className="shrink-0 font-mono text-xs text-accent-2">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
