'use client'

import { useI18n } from '@/lib/i18n/provider'
import type { RepaymentEscrowDeploymentDraft } from '@/lib/trustless/repayment-deployment-draft'
import { compareRepaymentEscrowDrafts } from '@/lib/trustless/repayment-deployment-draft'

type EscrowPayloadDiffProps = {
  readonly generated: RepaymentEscrowDeploymentDraft
  readonly reviewed: RepaymentEscrowDeploymentDraft
}

/** "Changes from generated values" table — hidden when there are no changes. */
export function EscrowPayloadDiff({ generated, reviewed }: EscrowPayloadDiffProps) {
  const { t } = useI18n()
  const changes = compareRepaymentEscrowDrafts(generated, reviewed)
  if (changes.length === 0) return null

  return (
    <section className="record-list space-y-2 rounded-xl border p-3">
      <h3 className="text-sm font-semibold">{t('repaymentEscrow.payloadDiff.title')}</h3>
      <table className="workspace-records w-full text-sm">
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="py-1 pr-2 font-medium">{t('repaymentEscrow.payloadDiff.field')}</th>
            <th className="py-1 pr-2 font-medium">{t('repaymentEscrow.payloadDiff.generated')}</th>
            <th className="py-1 font-medium">{t('repaymentEscrow.payloadDiff.final')}</th>
          </tr>
        </thead>
        <tbody>
          {changes.map((change) => (
            <tr key={change.path} className="border-t border-border/60">
              <td className="py-1 pr-2">{change.path}</td>
              <td
                data-label={t('repaymentEscrow.payloadDiff.generated')}
                className="break-all text-muted-foreground"
                title={change.generated}
              >
                {change.generated}
              </td>
              <td
                data-label={t('repaymentEscrow.payloadDiff.final')}
                className="break-all font-medium"
                title={change.reviewed}
              >
                {change.reviewed}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
