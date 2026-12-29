import type { Locale } from '@/lib/i18n/config'
import { formatMoney, intlLocales } from '@/lib/i18n/format'
import { WorkspaceMetrics } from '@/components/dashboard/workspace-metrics'
import type { ReferralSummaryMetrics } from '@/lib/referrals/get-supplier-referral-dashboard'

type Labels = {
  acquisitionTitle: string
  financingTitle: string
  invitationsCreated: string
  validInvitations: string
  linkOpens: string
  accountsCreated: string
  onboardedPymes: string
  conversionRate: string
  referredPymes: string
  activeReferred: string
  requestedVolume: string
  fundedVolume: string
}

type Props = {
  locale: Locale
  summary: ReferralSummaryMetrics
  labels: Labels
}

export function ReferralSummaryCards({ locale, summary, labels }: Props) {
  const conversionPct = summary.conversionRate.toLocaleString(intlLocales[locale], {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="workspace-heading">{labels.acquisitionTitle}</h2>
        <div className="mt-4">
          <WorkspaceMetrics
            columns={3}
            items={[
              { label: labels.invitationsCreated, value: summary.invitationsCreated },
              { label: labels.validInvitations, value: summary.validInvitations },
              { label: labels.linkOpens, value: summary.linkOpens },
              { label: labels.accountsCreated, value: summary.accountsCreated },
              { label: labels.onboardedPymes, value: summary.onboardedPymes },
              { label: labels.conversionRate, value: conversionPct },
            ]}
          />
        </div>
      </div>
      <div>
        <h2 className="workspace-heading">{labels.financingTitle}</h2>
        <div className="mt-4">
          <WorkspaceMetrics
            columns={4}
            items={[
              { label: labels.referredPymes, value: summary.referredPymes },
              { label: labels.activeReferred, value: summary.activeReferredPymes },
              { label: labels.requestedVolume, value: formatMoney(locale, summary.requestedVolume) },
              { label: labels.fundedVolume, value: formatMoney(locale, summary.fundedVolume) },
            ]}
          />
        </div>
      </div>
    </div>
  )
}
