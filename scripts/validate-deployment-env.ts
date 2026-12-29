/**
 * Checks that an environment selects the Stellar network its deployment target must use.
 *
 *   main production         -> Mainnet
 *   develop preview/staging -> Testnet
 *   local development       -> Testnet (default)
 *
 * A Next.js production build also runs for Vercel Preview, so NODE_ENV cannot tell a Mainnet
 * release apart. The target comes from MERCATO_DEPLOYMENT_TARGET when declared, otherwise from
 * Vercel's VERCEL_ENV, otherwise it is local.
 *
 * Usage:
 *   bun scripts/validate-deployment-env.ts             validate the current environment
 *   bun scripts/validate-deployment-env.ts --fixtures  run every case in scripts/fixtures/deployment
 *
 * Messages print variable names, the network selectors, and the deployment metadata. Keys,
 * addresses, and other values are never printed.
 * The script reads environment variables and files only. It makes no network calls.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

type Env = Record<string, string | undefined>
type StellarNetwork = 'testnet' | 'mainnet'
type DeploymentTarget = 'production' | 'staging' | 'local'

type Issue = { code: string; message: string }

type ValidationResult = {
  target: DeploymentTarget | null
  targetSource: string
  expectedNetwork: StellarNetwork | null
  pollarEnabled: boolean
  issues: Issue[]
}

const TARGET_VARIABLE = 'MERCATO_DEPLOYMENT_TARGET'
const PRODUCTION_BRANCH = 'main'

const NETWORK_BY_TARGET: Record<DeploymentTarget, StellarNetwork> = {
  production: 'mainnet',
  staging: 'testnet',
  local: 'testnet',
}

const TARGET_BY_VERCEL_ENV: Record<string, DeploymentTarget> = {
  production: 'production',
  preview: 'staging',
  development: 'local',
}

const VERCEL_SETTINGS: Record<DeploymentTarget, string> = {
  production: 'the Vercel Production environment',
  staging: 'the Vercel Preview environment',
  local: '.env.local, then restart the dev server',
}
/** A declared target runs outside Vercel Production and Preview, so Vercel settings are not the fix. */
const DECLARED_SETTINGS = "this environment's settings (.env.local or the host)"

/** Values the deployed app cannot run without. Presence is checked, contents are not. */
const REQUIRED_WHEN_DEPLOYED = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
]

/** Fixture values for these must never appear in output. */
const SENSITIVE_VARIABLES = [
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'TRUSTLESS_API_KEY',
  'NEXT_PUBLIC_TRUSTLESS_WORK_API_KEY',
  'NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY',
  'POLLAR_PUBLISHABLE_KEY',
  'POLLAR_SECRET_KEY',
]

const POLLAR_MAINNET_KEY_PREFIX = 'pub_mainnet_'
const STELLAR_ACCOUNT_ID = /^G[A-Z2-7]{55}$/

function value(env: Env, name: string): string | undefined {
  return env[name]?.trim() || undefined
}

function isStellarNetwork(input: string): input is StellarNetwork {
  return input === 'mainnet' || input === 'testnet'
}

function networkLabel(network: StellarNetwork): string {
  return network === 'mainnet' ? 'Mainnet' : 'Testnet'
}

function resolveTarget(env: Env): {
  target: DeploymentTarget | null
  source: string
  issues: Issue[]
} {
  const issues: Issue[] = []
  const declared = value(env, TARGET_VARIABLE)
  const vercelEnv = value(env, 'VERCEL_ENV')
  const vercelTarget = vercelEnv ? TARGET_BY_VERCEL_ENV[vercelEnv] : undefined

  if (declared && !(declared in NETWORK_BY_TARGET)) {
    issues.push({
      code: 'TARGET_UNKNOWN',
      message: `${TARGET_VARIABLE} is ${JSON.stringify(declared)}. Use production, staging, or local.`,
    })
    return { target: null, source: TARGET_VARIABLE, issues }
  }

  if (vercelEnv && !vercelTarget) {
    issues.push({
      code: 'TARGET_UNKNOWN',
      message: `VERCEL_ENV is ${JSON.stringify(vercelEnv)}, which has no network mapping. Expected production, preview, or development.`,
    })
    return { target: null, source: 'VERCEL_ENV', issues }
  }

  const declaredTarget = declared as DeploymentTarget | undefined

  // A build Vercel serves as Production or Preview keeps Vercel's target. Declaring another one
  // there would let a Preview build select Mainnet, or a Production build select Testnet.
  if (declaredTarget && vercelTarget && vercelTarget !== 'local' && declaredTarget !== vercelTarget) {
    issues.push({
      code: 'TARGET_CONFLICT',
      message: `${TARGET_VARIABLE}=${declaredTarget} conflicts with VERCEL_ENV=${vercelEnv} (${vercelTarget}). Remove ${TARGET_VARIABLE} from ${VERCEL_SETTINGS[vercelTarget]} or make it ${vercelTarget}.`,
    })
    return { target: null, source: TARGET_VARIABLE, issues }
  }

  const target = declaredTarget ?? vercelTarget ?? 'local'
  const source = declaredTarget
    ? `${TARGET_VARIABLE}=${declaredTarget}`
    : vercelEnv
      ? `VERCEL_ENV=${vercelEnv}`
      : 'no deployment metadata'

  const branch = value(env, 'VERCEL_GIT_COMMIT_REF')
  if (vercelEnv === 'production' && branch && branch !== PRODUCTION_BRANCH) {
    issues.push({
      code: 'PRODUCTION_BRANCH',
      message: `Vercel Production is building branch ${JSON.stringify(branch)}. Production (Mainnet) deploys from ${PRODUCTION_BRANCH} only. Deploy this branch as a Preview.`,
    })
  }

  return { target, source, issues }
}

function validateDeploymentEnv(env: Env): ValidationResult {
  const { target, source, issues } = resolveTarget(env)
  const pollarKey = value(env, 'NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY')
  const pollarEnabled = Boolean(pollarKey)

  if (!target) {
    return { target, targetSource: source, expectedNetwork: null, pollarEnabled, issues }
  }

  const expected = NETWORK_BY_TARGET[target]
  const deployed = target !== 'local'
  const where = value(env, TARGET_VARIABLE) ? DECLARED_SETTINGS : VERCEL_SETTINGS[target]

  // The app compares this selector to the exact string "mainnet" and treats everything else as
  // Testnet, so a typo or stray capital has to fail here instead.
  const selector = env.NEXT_PUBLIC_TRUSTLESS_NETWORK || undefined
  if (!selector) {
    if (deployed) {
      issues.push({
        code: 'NETWORK_MISSING',
        message: `NEXT_PUBLIC_TRUSTLESS_NETWORK is not set. Set it to ${expected} in ${where}.`,
      })
    }
  } else if (!isStellarNetwork(selector)) {
    issues.push({
      code: 'NETWORK_INVALID',
      message: `NEXT_PUBLIC_TRUSTLESS_NETWORK is ${JSON.stringify(selector)}. The app reads anything other than the exact value "mainnet" as Testnet. Set it to ${expected} in ${where}.`,
    })
  } else if (selector !== expected) {
    issues.push({
      code: 'NETWORK_MISMATCH',
      message:
        value(env, TARGET_VARIABLE) || value(env, 'VERCEL_ENV')
          ? `NEXT_PUBLIC_TRUSTLESS_NETWORK is ${selector}, and the ${target} target must use ${networkLabel(expected)}. Set it to ${expected} in ${where}.`
          : `NEXT_PUBLIC_TRUSTLESS_NETWORK is mainnet and no deployment metadata was found, so this build counts as local, which must use Testnet. On Vercel, enable system environment variables so VERCEL_ENV is set. For a Mainnet rehearsal or a host outside Vercel, set ${TARGET_VARIABLE}=production. For local development, set the selector to testnet in .env.local.`,
    })
  }

  // Wallet balances treat either selector being "mainnet" as Mainnet, so this one has to agree
  // even when Pollar sign-in is off.
  const pollarSelector = env.NEXT_PUBLIC_POLLAR_NETWORK || undefined
  if (pollarSelector && !isStellarNetwork(pollarSelector)) {
    issues.push({
      code: 'POLLAR_NETWORK_INVALID',
      message: `NEXT_PUBLIC_POLLAR_NETWORK is ${JSON.stringify(pollarSelector)}. Set it to ${expected} in ${where}.`,
    })
  } else if (pollarSelector && pollarSelector !== expected) {
    issues.push({
      code: 'POLLAR_NETWORK_MISMATCH',
      message: `NEXT_PUBLIC_POLLAR_NETWORK is ${pollarSelector}, and the ${target} target must use ${networkLabel(expected)}. Set it to ${expected} in ${where}.`,
    })
  }

  if (pollarEnabled) {
    if (!pollarSelector && expected === 'mainnet') {
      issues.push({
        code: 'POLLAR_NETWORK_MISSING',
        message: `Pollar is enabled and NEXT_PUBLIC_POLLAR_NETWORK is not set, so the server records Pollar wallets as Testnet. Set it to mainnet in ${where}.`,
      })
    }

    const publishableKeys = [
      'NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY',
      'POLLAR_PUBLISHABLE_KEY',
    ]
    for (const name of publishableKeys) {
      const key = value(env, name)
      if (!key) continue
      const keyNetwork: StellarNetwork = key.startsWith(POLLAR_MAINNET_KEY_PREFIX)
        ? 'mainnet'
        : 'testnet'
      if (keyNetwork !== expected) {
        issues.push({
          code: 'POLLAR_KEY_MISMATCH',
          message: `${name} is a ${networkLabel(keyNetwork)} key, and the ${target} target must use ${networkLabel(expected)}. Use the ${networkLabel(expected)} publishable key from the Pollar dashboard in ${where}.`,
        })
      }
    }

    if (deployed && !value(env, 'POLLAR_SECRET_KEY')) {
      issues.push({
        code: 'POLLAR_SECRET_MISSING',
        message: `Pollar is enabled and POLLAR_SECRET_KEY is not set. Add the ${networkLabel(expected)} secret key in ${where}, or remove NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY to turn Pollar off.`,
      })
    }
  }

  if (deployed) {
    for (const name of REQUIRED_WHEN_DEPLOYED) {
      if (!value(env, name)) {
        issues.push({
          code: 'REQUIRED_MISSING',
          message: `${name} is not set. Add it in ${where}.`,
        })
      }
    }

    // The Trustless Work proxy accepts the older public key name on Testnet only.
    const hasTrustlessKey =
      value(env, 'TRUSTLESS_API_KEY') ||
      (expected === 'testnet' && value(env, 'NEXT_PUBLIC_TRUSTLESS_WORK_API_KEY'))
    if (!hasTrustlessKey) {
      issues.push({
        code: 'REQUIRED_MISSING',
        message: `TRUSTLESS_API_KEY is not set. Add the ${networkLabel(expected)} Trustless Work key in ${where}.`,
      })
    }

    const feeVariable = value(env, 'NEXT_PUBLIC_MERCATO_FEE_ADDRESS')
      ? 'NEXT_PUBLIC_MERCATO_FEE_ADDRESS'
      : 'NEXT_PUBLIC_MERCATO_PLATFORM_ADDRESS'
    const feeAddress = value(env, feeVariable)
    if (!feeAddress) {
      issues.push({
        code: 'REQUIRED_MISSING',
        message: `NEXT_PUBLIC_MERCATO_FEE_ADDRESS is not set. Add the ${networkLabel(expected)} fee account in ${where}.`,
      })
    } else if (!STELLAR_ACCOUNT_ID.test(feeAddress)) {
      issues.push({
        code: 'FEE_ADDRESS_INVALID',
        message: `${feeVariable} is not a Stellar account id (G followed by 55 characters). Set the ${networkLabel(expected)} fee account in ${where}.`,
      })
    }
  }

  return { target, targetSource: source, expectedNetwork: expected, pollarEnabled, issues }
}

function report(result: ValidationResult): string[] {
  if (result.issues.length > 0) {
    return [
      `Deployment configuration is invalid (target: ${result.target ?? 'unresolved'}, from ${result.targetSource}).`,
      ...result.issues.map((issue) => `  - [${issue.code}] ${issue.message}`),
      'See "Deployment networks" in SETUP.md.',
    ]
  }
  const network = networkLabel(result.expectedNetwork as StellarNetwork)
  const wallets = result.pollarEnabled ? 'Stellar Wallets Kit and Pollar' : 'Stellar Wallets Kit'
  return [
    `Deployment configuration OK: ${result.target} target (${result.targetSource}), Stellar ${network}, wallets: ${wallets}.`,
  ]
}

function parseEnvFile(text: string): Env {
  const env: Env = {}
  for (const line of text.split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line)
    if (match) env[match[1]] = match[2]
  }
  return env
}

/** Each fixture starts with `# expect: ok` or `# expect: CODE, CODE`. */
function runFixtures(directory: string): boolean {
  const files = readdirSync(directory)
    .filter((file) => file.endsWith('.env'))
    .sort()
  let passed = 0

  for (const file of files) {
    const text = readFileSync(join(directory, file), 'utf8')
    const expectLine = /^# expect:(.*)$/m.exec(text)
    const expectedCodes = (expectLine?.[1] ?? '')
      .split(',')
      .map((code) => code.trim())
      .filter((code) => code && code !== 'ok')
      .sort()

    const env = parseEnvFile(text)
    const result = validateDeploymentEnv(env)
    const output = report(result)
    const actualCodes = [...new Set(result.issues.map((issue) => issue.code))].sort()

    const leaked = SENSITIVE_VARIABLES.filter((name) => {
      const secret = value(env, name)
      return secret ? output.some((line) => line.includes(secret)) : false
    })

    const problems: string[] = []
    if (!expectLine) problems.push('missing "# expect:" line')
    if (actualCodes.join() !== expectedCodes.join()) {
      problems.push(
        `expected [${expectedCodes.join(', ') || 'ok'}], got [${actualCodes.join(', ') || 'ok'}]`,
      )
    }
    if (leaked.length > 0) problems.push(`output contains the value of ${leaked.join(', ')}`)

    if (problems.length === 0) {
      passed++
      console.log(`✅ ${file}: ${expectedCodes.join(', ') || 'ok'}`)
    } else {
      console.log(`❌ ${file}: ${problems.join('; ')}`)
      for (const line of output) console.log(`     ${line}`)
    }
  }

  console.log(`\n${passed}/${files.length} deployment fixtures behaved as expected.`)
  return files.length > 0 && passed === files.length
}

if (process.argv.includes('--fixtures')) {
  process.exit(runFixtures(join(__dirname, 'fixtures', 'deployment')) ? 0 : 1)
} else {
  const result = validateDeploymentEnv(process.env)
  const lines = report(result)
  if (result.issues.length > 0) {
    for (const line of lines) console.error(line)
    process.exit(1)
  }
  for (const line of lines) console.log(line)
}
