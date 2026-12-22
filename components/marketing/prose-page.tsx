import { PageHero } from './section-heading'

export function ProsePage({
  eyebrow,
  title,
  intro,
  sections,
}: {
  eyebrow: string
  title: string
  intro?: string
  sections: { heading: string; body: string[] }[]
}) {
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} description={intro} />
      <div className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-16 md:px-6">
        {sections.map((s) => (
          <section key={s.heading} className="flex flex-col gap-3">
            <h2 className="font-serif text-2xl font-semibold text-primary">{s.heading}</h2>
            {s.body.map((p) => (
              <p key={p} className="leading-relaxed text-foreground/85">
                {p}
              </p>
            ))}
          </section>
        ))}
      </div>
    </>
  )
}
