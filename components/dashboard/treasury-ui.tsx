import { ArrowDown, Landmark, Sprout, Wallet } from 'lucide-react'
import { Row } from '@/components/dashboard/vault-ui'
import { VAULT_SLIPPAGE_BPS } from '@/lib/defindex/client-config'
import { intlLocales } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'
import { getAppStellarNetwork } from '@/lib/stellar/network-config'
import { truncateContractAddress } from '@/lib/defindex/vault-display'

export const switchStyle = 'h-12 w-full rounded-full bg-muted p-1'
export const choiceStyle = 'h-full flex-1 rounded-full px-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none'

export function NetworkLabel({ network = getAppStellarNetwork() }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium">
      <span className={`size-2 rounded-full ${network === 'mainnet' ? 'bg-primary' : 'bg-amber-500'}`} />
      Stellar {network === 'mainnet' ? 'Mainnet' : 'Testnet'}
    </span>
  )
}

export function TransferRoute({ toWallet, wallet, vault, symbol = 'USDC' }: {
  toWallet: boolean
  wallet?: string | null
  vault?: string
  symbol?: string
}) {
  const { messages: { treasury: m } } = useI18n()
  const account = { icon: Wallet, title: m.wallet, detail: wallet ? truncateContractAddress(wallet) : m.disconnected, unit: symbol }
  const other = vault
    ? { icon: Sprout, title: m.vault, detail: truncateContractAddress(vault), unit: symbol }
    : { icon: Landmark, title: m.bank, detail: m.fiat, unit: '' }

  return (
    <ol className="relative rounded-2xl bg-mist px-4 dark:bg-muted">
      {(toWallet ? [other, account] : [account, other]).map(({ icon: Icon, title, detail, unit }, index) => (
        <li key={title} className="flex items-center gap-3 py-4 text-sm first:border-b">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-card text-primary"><Icon className="size-4" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">{index ? m.to : m.from}</p>
            <p className="font-semibold">{title}</p>
            <p className="break-words text-xs text-muted-foreground">{detail}</p>
          </div>
          <span className="text-xs font-medium">{unit}</span>
          {!index && <ArrowDown aria-hidden className="absolute left-[26px] top-1/2 size-4 -translate-y-1/2 bg-mist text-primary dark:bg-muted" />}
        </li>
      ))}
    </ol>
  )
}

export function VaultTerms({ fees }: { fees?: { vaultFee: number; defindexFee: number } }) {
  const { locale, messages: { treasury: m } } = useI18n()
  const percent = (bps: number) => Number.isFinite(bps)
    ? (bps / 100).toLocaleString(intlLocales[locale], { maximumFractionDigits: 2 }) + '%'
    : '—'
  return (
    <>
      <Row label={m.slippage} value={percent(VAULT_SLIPPAGE_BPS)} />
      {fees && <>
        <Row label={m.fee} value={percent(fees.vaultFee)} />
        <Row label={m.protocol} value={percent(fees.defindexFee)} />
      </>}
    </>
  )
}
