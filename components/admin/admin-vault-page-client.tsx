'use client'

import { choiceStyle, NetworkLabel, switchStyle } from '@/components/dashboard/treasury-ui'
import { Landmark, Settings2 } from 'lucide-react'
import { AdminDefindexVaultPanel } from '@/components/admin/admin-defindex-vault-panel'
import { AdminVaultMonitor } from '@/components/admin/admin-vault-monitor'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useI18n } from '@/lib/i18n/provider'

type AdminVaultPageClientProps = {
  configuredVaultAddress: string
}

export function AdminVaultPageClient({ configuredVaultAddress }: AdminVaultPageClientProps) {
  const { messages } = useI18n()
  const m = messages.adminVaultMonitor

  return (
    <Tabs defaultValue="monitor" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList className={switchStyle + ' max-w-md'}>
          <TabsTrigger value="monitor" className={choiceStyle + ' gap-2'}>
            <Landmark className="hidden size-4 sm:block" aria-hidden />
            {m.tabMonitor}
          </TabsTrigger>
          <TabsTrigger value="setup" className={choiceStyle + ' gap-2'}>
            <Settings2 className="hidden size-4 sm:block" aria-hidden />
            {m.tabSetup}
          </TabsTrigger>
        </TabsList>
        <NetworkLabel />
      </div>

      <TabsContent value="monitor" className="mt-0">
        <AdminVaultMonitor configuredVaultAddress={configuredVaultAddress} />
      </TabsContent>

      <TabsContent value="setup" className="mt-0 space-y-6">
        <AdminDefindexVaultPanel configuredVaultAddress={configuredVaultAddress} />
      </TabsContent>
    </Tabs>
  )
}
