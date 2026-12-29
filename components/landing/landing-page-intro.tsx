import Image from 'next/image'
import { getServerDictionary } from '@/lib/i18n/server'

export async function LandingPartnersStrip() {
  const { nav } = await getServerDictionary()
  return (
    <div id="built-with" className="market-wrap landing-section-anchor">
      <div className="flex flex-col items-center justify-center gap-5 border-t py-8 text-[#485c56] dark:text-neutral-300 lg:flex-row lg:gap-16 lg:py-10">
        <p className="text-sm font-medium">{nav.builtWith}</p>
        <div className="grid grid-cols-2 items-center justify-items-center gap-x-8 gap-y-6 sm:flex sm:gap-10 xl:gap-20">
          <a href="https://stellar.org" className="flex items-center gap-2 text-[1.6rem] font-medium leading-none tracking-[-0.045em] hover:text-foreground">
            <svg viewBox="0 0 32 32" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.8" aria-hidden>
              <path d="M4.2 17A12 12 0 0 1 25.9 9.2M27.8 15A12 12 0 0 1 6.1 22.8M1 19.7 31 5M1 27 31 12.3" />
            </svg>
            Stellar
          </a>
          <a href="https://www.circle.com/usdc" className="flex items-center gap-2 text-2xl font-semibold tracking-tight hover:text-foreground">
            <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
              <circle cx="16" cy="16" r="16" fill="currentColor" />
              <path d="M12 5a11.7 11.7 0 0 0 0 22M20 5a11.7 11.7 0 0 1 0 22M16 8v2m0 12v2m4-11c0-4-8-4-8 0s8 2 8 6-8 4-8 0" className="stroke-background" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            </svg>
            USDC
          </a>
          <a href="https://trustlesswork.com" className="flex items-center gap-2 whitespace-nowrap font-semibold tracking-tight hover:text-foreground sm:text-xl">
            <Image src="/trustless-work-logo.png" alt="" width={28} height={28} className="size-6 object-contain brightness-0 opacity-65 dark:invert sm:size-7" />
            Trustless Work
          </a>
          <a href="https://defindex.io">
            <Image src="/defindex-logo.svg" alt="DeFindex" width={124} height={26} className="h-auto w-28 brightness-0 opacity-65 hover:opacity-100 dark:invert sm:w-[124px]" />
          </a>
        </div>
      </div>
    </div>
  )
}
