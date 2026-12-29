import { ArrowUp, Plus } from 'lucide-react'
import type { BlogSection } from '@/lib/blog/types'
import { cn } from '@/lib/utils'

export function BlogArticleBody({ sections, lang, copy }: {
  sections: BlogSection[]
  lang: string
  copy: { faq: string; contents: string; top: string }
}) {
  const links = sections.map((section, index) => {
    const label = section.type === 'heading' && section.level === 2
      ? section.text : section.type === 'faq' ? copy.faq : null
    return label && (
      <li key={index}>
        <a href={`#section-${index}`} lang={section.type === 'heading' ? lang : undefined}
          className="block py-2 leading-snug text-muted-foreground hover:text-primary hover:underline">{label}</a>
      </li>
    )
  })
  return (
    <div className="mx-auto grid max-w-5xl items-start gap-7 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
      <nav className="text-sm lg:sticky lg:top-24" aria-label={copy.contents}>
        <details className="rounded-xl bg-mist px-4 py-3 dark:bg-muted lg:hidden">
          <summary className="cursor-pointer font-medium text-primary">{copy.contents}</summary>
          <ul className="mt-3">{links}</ul>
        </details>
        <div className="hidden max-h-[calc(100dvh-8rem)] overflow-y-auto lg:block">
          <p className="mb-3 font-semibold">{copy.contents}</p>
          <ul>{links}</ul>
          <a href="#main" className="mt-4 inline-flex items-center gap-2 border-t pt-5 font-medium text-primary hover:underline">
            <ArrowUp size={16} aria-hidden />{copy.top}
          </a>
        </div>
      </nav>
      <div lang={lang} className="mx-auto min-w-0 max-w-[68ch] space-y-5 text-[1.0625rem] leading-[1.75] text-foreground/90 sm:text-lg">
        {sections.map((section, index) => {
          const id = `section-${index}`
          switch (section.type) {
            case 'paragraph':
              return <p key={id}>{section.text}</p>
            case 'heading': {
              const Heading = section.level === 2 ? 'h2' : 'h3'
              return (
                <Heading key={id} id={id} className={cn('workspace-heading scroll-mt-24 text-pretty pt-6 first:pt-0',
                  section.level === 2 && 'sm:text-3xl')}>{section.text}</Heading>
              )
            }
            case 'list': {
              const List = section.ordered ? 'ol' : 'ul'
              return (
                <List key={id} className={cn('space-y-3 pl-6 marker:font-semibold marker:text-primary',
                  section.ordered ? 'list-decimal' : 'list-disc')}>
                  {section.items.map((item) => <li key={item} className="pl-1">{item}</li>)}
                </List>
              )
            }
            case 'callout':
              return (
                <aside key={id} className="rounded-2xl bg-mist p-5 text-base leading-relaxed dark:bg-muted sm:p-7">
                  {section.title && <p className="mb-2 font-semibold text-primary">{section.title}</p>}
                  <p>{section.text}</p>
                </aside>
              )
            case 'faq':
              return (
                <section key={id} id={id} className="scroll-mt-24 pt-7">
                  <h2 className="workspace-heading mb-5 sm:text-3xl">{copy.faq}</h2>
                  <div className="divide-y border-y">
                    {section.items.map((item) => (
                      <details key={item.question} className="group">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold leading-snug tracking-tight hover:text-primary [&::-webkit-details-marker]:hidden">
                          {item.question}<Plus size={18} aria-hidden className="shrink-0 text-primary group-open:rotate-45" />
                        </summary>
                        <p className="pb-6 text-base leading-relaxed">{item.answer}</p>
                      </details>
                    ))}
                  </div>
                </section>
              )
          }
        })}
      </div>
    </div>
  )
}
