import { cn } from '@/lib/utils'
import Image from 'next/image'

type MercatoLogoProps = {
  className?: string
  /** White mark on brand-colored or dark solid backgrounds */
  onBrand?: boolean
}

/** Brand mark from `/mercato.svg`. Use next to visible “MERCATO” text; decorative when that text is present. */
export function MercatoLogo({ className, onBrand }: MercatoLogoProps) {
  return (
    <Image
      src="/mercato.svg"
      alt=""
      aria-hidden
      width={20}
      height={20}
      className={cn(
        'h-5 w-auto max-w-full object-contain',
        onBrand ? 'brightness-0 invert' : 'dark:brightness-0 dark:invert',
        className,
      )}
    />
  )
}

export function MercatoWordmark() {
  return (
    <span className="inline-flex items-center gap-2 align-middle text-[1.6rem] max-[360px]:text-xl font-bold leading-none tracking-[-0.055em] text-pine dark:text-white">
      <span
        aria-hidden
        className="size-7 max-[360px]:size-6 bg-evergreen dark:bg-white"
        style={{ mask: 'url(/mercato.svg) center / 165% auto no-repeat' }}
      />
      Mercato
    </span>
  )
}
