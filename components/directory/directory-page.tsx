import { Suspense, type ReactNode } from 'react'
import Link from 'next/link'
import { Navigation } from '@/components/navigation'
import { Skeleton } from '@/components/ui/skeleton'
import { getServerDictionary } from '@/lib/i18n/server'
import { cn } from '@/lib/utils'

const directories = ['suppliers', 'pymes', 'investors'] as const
export type DirectoryKind = typeof directories[number]

function ResultsSkeleton() {
  return (
    <div aria-busy="true">
      <Skeleton className="h-40 rounded-2xl md:h-20" />
      <Skeleton className="my-6 h-7 w-40" />
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((id) => <Skeleton key={id} className="h-72 rounded-2xl" />)}
      </div>
    </div>
  )
}

export async function DirectoryPage({ kind, children }: { kind: DirectoryKind; children?: ReactNode }) {
  const m = await getServerDictionary()
  const page = m[`${kind}Page`]
  return (
    <div className="flex min-h-screen flex-col">
      <Navigation />
      <main id="main" tabIndex={-1} className="market-wrap finance-workspace py-8 pb-16 sm:pt-12">
        <header className="mb-7 flex flex-col justify-between gap-5 lg:mb-9 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h1 className="market-heading">{page.title}</h1>
            <p className="mt-3 max-w-xl leading-relaxed text-muted-foreground">
              {'description' in page ? page.description : page.subtitle}
            </p>
          </div>
          <nav aria-label={m.directory.explore} className="inline-flex max-w-full flex-wrap self-start rounded-3xl bg-muted/70 p-1 lg:shrink-0 lg:self-center">
            {directories.map((key) => (
              <Link
                key={key}
                href={`/${key}`}
                aria-current={key === kind ? 'page' : undefined}
                className={cn(
                  'flex min-h-10 items-center rounded-full px-3 text-sm font-medium transition-colors max-[390px]:px-2 max-[390px]:text-xs sm:px-5',
                  key === kind ? 'bg-evergreen text-white' : 'text-muted-foreground hover:text-primary',
                )}
              >
                {m.directory[key]}
              </Link>
            ))}
          </nav>
        </header>
        <Suspense fallback={<ResultsSkeleton />}>{children ?? <ResultsSkeleton />}</Suspense>
      </main>
    </div>
  )
}
