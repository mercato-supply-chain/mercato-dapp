export type OnboardingUserType = 'pyme' | 'investor' | 'supplier'

export const ONBOARDING_SETTINGS_PATH = '/settings?onboarding=1'

export function needsOnboarding(userType: string | null | undefined): boolean {
  return !userType
}

export function isOnboardingUserType(value: string): value is OnboardingUserType {
  return value === 'pyme' || value === 'investor' || value === 'supplier'
}

export function resolveSignupUserType(meta: unknown): OnboardingUserType | null {
  if (typeof meta !== 'string') return null
  const trimmed = meta.trim()
  return isOnboardingUserType(trimmed) ? trimmed : null
}

export type OnboardingStepId = 'role' | 'profile' | 'completion'

export const OnboardingStepIds = ['role', 'profile', 'completion'] as const satisfies readonly OnboardingStepId[]

export const ONBOARDING_STEP_STORAGE_KEY = 'pollar.onboarding.v1'

export interface OnboardingPersistedState {
  step: OnboardingStepId
  userType: OnboardingUserType | null
  referralCode: string
}

export function isOnboardingStepId(value: unknown): value is OnboardingStepId {
  return value === 'role' || value === 'profile' || value === 'completion'
}

export function stepIndex(step: OnboardingStepId): number {
  return OnboardingStepIds.indexOf(step)
}

export function clampStep(step: OnboardingStepId): OnboardingStepId {
  const index = stepIndex(step)
  if (index < 0) return 'role'
  return OnboardingStepIds[Math.min(index, OnboardingStepIds.length - 1)]
}

export function resolveResumeStep(state: OnboardingPersistedState | null): OnboardingStepId {
  if (!state) return 'role'
  if (!state.userType) return 'role'
  if (state.step === 'completion') return 'profile'
  return state.step
}

export function sanitizePersistedState(raw: unknown): OnboardingPersistedState | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  const step = isOnboardingStepId(obj.step) ? obj.step : 'role'
  const userType =
    typeof obj.userType === 'string' && isOnboardingUserType(obj.userType)
      ? obj.userType
      : null
  const referralCode = typeof obj.referralCode === 'string' ? obj.referralCode.slice(0, 64) : ''
  return { step, userType, referralCode }
}

export function scopedStorageKey(userId: string): string {
  return `${ONBOARDING_STEP_STORAGE_KEY}:${userId} `
}
