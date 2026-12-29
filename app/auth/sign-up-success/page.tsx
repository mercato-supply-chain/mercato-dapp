import Link from 'next/link'
import { MailCheck } from 'lucide-react'
import { AuthHeading, AuthSplitShell } from '@/components/auth/auth-split-shell'
import { getServerDictionary } from '@/lib/i18n/server'

export default async function SignUpSuccessPage() {
  const { auth } = await getServerDictionary()
  return (
    <AuthSplitShell asideTitle={auth.signUpAsideTitle} asideBody={auth.signUpAsideBody}>
      <MailCheck className="mb-5 size-10 text-primary" aria-hidden />
      <AuthHeading title={auth.resetEmailSentTitle}>{auth.verifyEmail}</AuthHeading>
      <p className="mb-6 text-sm leading-relaxed text-muted-foreground">{auth.verifyHint}</p>
      <Link href="/auth/login" className="market-action w-full">{auth.backToLogin}</Link>
    </AuthSplitShell>
  )
}
