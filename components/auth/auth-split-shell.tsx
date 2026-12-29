import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { MercatoWordmark } from '@/components/mercato-logo'
import { LanguageSwitcher } from '@/components/language-switcher'
import { ThemeToggle } from '@/components/theme-toggle'

export function AuthSplitShell({ asideTitle, asideBody, children }: {
  asideTitle: string
  asideBody: string
  children: ReactNode
}) {
  return (
    <div className="finance-workspace grid min-h-svh lg:grid-cols-[48%_1fr]">
      <aside className="sticky top-0 hidden h-dvh p-4 pr-0 lg:block" aria-hidden>
        <div className="relative flex h-full items-end overflow-hidden rounded-3xl bg-pine">
          <Image
            src="/coffee-roastery.webp"
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 48vw, 0px"
            className="object-cover object-[64%_center]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#032b22] via-[#052e2426] to-transparent" />
          <div className="relative p-9 text-white xl:p-14">
            <p className="max-w-[18ch] text-balance text-[clamp(2.25rem,3.7vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.05em]">
              {asideTitle}
            </p>
            <p className="mt-4 max-w-md text-pretty leading-relaxed text-white/95">{asideBody}</p>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="flex items-center justify-between gap-2 px-5 py-5 sm:px-9 xl:px-12 xl:py-7">
          <Link href="/" className="rounded-md focus-visible:outline-2 focus-visible:outline-ring">
            <MercatoWordmark />
          </Link>
          <div className="flex items-center gap-1">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="flex flex-1 flex-col justify-center px-5 pb-12 pt-6 sm:px-10 lg:pb-16">
          <div className="mx-auto w-full max-w-[27rem] [overflow-wrap:anywhere]">{children}</div>
        </main>
      </div>
    </div>
  )
}

export function AuthHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-balance text-[2.125rem] font-semibold leading-[1.1] tracking-[-0.05em] text-pine dark:text-foreground sm:text-[2.625rem]">{title}</h1>
      <p className="mt-3 text-pretty leading-relaxed text-muted-foreground">{children}</p>
    </div>
  )
}
