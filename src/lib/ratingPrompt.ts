import { getFirstInstallTime } from 'react-native-device-info'
import { runSettingsOperation } from '../settings/persistence'
import { Storage } from './Storage'

export type RatingAction = 'gplay' | 'later' | 'support'

export type RatingPromptState = {
  installedAt: number
  lastPromptedAt?: number
  lastAction?: RatingAction
}

export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000
export const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000
export const SIX_WEEKS_MS = 42 * 24 * 60 * 60 * 1000

export const shouldShowPrompt = (
  state: RatingPromptState | null,
  now: number = Date.now(),
): boolean => {
  if (!state) {
    return false
  }
  if (state.lastPromptedAt == null) {
    return now - state.installedAt >= SEVEN_DAYS_MS
  }
  if (state.lastAction === 'gplay' || state.lastAction === 'support') {
    return now - state.lastPromptedAt >= SIX_WEEKS_MS
  }
  return now - state.lastPromptedAt >= FOURTEEN_DAYS_MS
}

async function getOrCreateRatingPromptState(now: number): Promise<RatingPromptState> {
  const savedState = await Storage.getRatingPrompt()
  if (savedState) {
    return savedState
  }
  const firstInstallTime = await getFirstInstallTime().catch(() => -1)
  const installedAt = Number.isFinite(firstInstallTime) && firstInstallTime > 0 && firstInstallTime <= now
    ? firstInstallTime
    : now
  const state = { installedAt }
  await Storage.setRatingPrompt(state)
  return state
}

export const checkAndRecordRatingPrompt = (now: number = Date.now()): Promise<boolean> =>
  runSettingsOperation(async () => {
    const state = await getOrCreateRatingPromptState(now)
    if (!shouldShowPrompt(state, now)) {
      return false
    }
    // Exiting the app with the prompt still open counts as postponing it.
    await Storage.setRatingPrompt({ ...state, lastPromptedAt: now, lastAction: 'later' })
    return true
  })

export const recordRatingPromptAction = (
  action: RatingAction,
  now: number = Date.now(),
): Promise<void> =>
  runSettingsOperation(async () => {
    const state = await getOrCreateRatingPromptState(now)
    await Storage.setRatingPrompt({ ...state, lastAction: action, lastPromptedAt: now })
  })
