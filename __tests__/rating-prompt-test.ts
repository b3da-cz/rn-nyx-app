import AsyncStorage from '@react-native-async-storage/async-storage'
import { getFirstInstallTime } from 'react-native-device-info'
import {
  checkAndRecordRatingPrompt,
  FOURTEEN_DAYS_MS,
  recordRatingPromptAction,
  SEVEN_DAYS_MS,
  SIX_WEEKS_MS,
  shouldShowPrompt,
} from '../src/lib/ratingPrompt'
import { Storage } from '../src/lib/Storage'
import { clearAccountStorage } from '../src/settings/persistence'

jest.mock('react-native-device-info', () => ({
  getFirstInstallTime: jest.fn(),
}))

const installedAt = 1700000000000
const firstPromptAt = installedAt + SEVEN_DAYS_MS

beforeEach(async () => {
  await Storage.removeAll()
  jest.mocked(getFirstInstallTime).mockReset().mockResolvedValue(installedAt)
})

it('waits seven days from the OS install date even when the first check is after login', async () => {
  expect(await checkAndRecordRatingPrompt(firstPromptAt - 1)).toBe(false)
  expect(await Storage.getRatingPrompt()).toEqual({ installedAt })
  expect(await checkAndRecordRatingPrompt(firstPromptAt)).toBe(true)
})

it('uses the original install date on a late first launch', async () => {
  expect(await checkAndRecordRatingPrompt(firstPromptAt + 1)).toBe(true)
  expect(await Storage.getRatingPrompt()).toMatchObject({ installedAt })
})

it('keeps the first recorded timestamp when the native install date is unavailable', async () => {
  jest.mocked(getFirstInstallTime).mockRejectedValueOnce(new Error('Unavailable'))
  expect(await checkAndRecordRatingPrompt(installedAt)).toBe(false)
  expect(await checkAndRecordRatingPrompt(firstPromptAt - 1)).toBe(false)
  expect(await checkAndRecordRatingPrompt(firstPromptAt)).toBe(true)
  expect(getFirstInstallTime).toHaveBeenCalledTimes(1)
})

it('applies the initial delay to an existing record created before the first prompt', async () => {
  const legacyState = { installedAt, isFreshInstall: false }
  await Storage.setRatingPrompt(legacyState)
  expect(await checkAndRecordRatingPrompt(firstPromptAt - 1)).toBe(false)
  expect(await checkAndRecordRatingPrompt(firstPromptAt)).toBe(true)
})

it('ignores a prior build number and keeps the original later deadline across updates', async () => {
  const legacyState = {
    installedAt,
    isFreshInstall: false,
    lastPromptedAt: firstPromptAt,
    lastPromptedVersion: 1,
    lastAction: 'later' as const,
  }
  await Storage.setRatingPrompt(legacyState)
  expect(await checkAndRecordRatingPrompt(firstPromptAt + SEVEN_DAYS_MS)).toBe(false)
  expect(await checkAndRecordRatingPrompt(firstPromptAt + FOURTEEN_DAYS_MS - 1)).toBe(false)
  expect(await Storage.getRatingPrompt()).toEqual(legacyState)
  expect(await checkAndRecordRatingPrompt(firstPromptAt + FOURTEEN_DAYS_MS)).toBe(true)
  expect(getFirstInstallTime).not.toHaveBeenCalled()
})

it.each(['later', 'gplay', 'support'] as const)('starts the repeat interval when the user chooses %s', async action => {
  await checkAndRecordRatingPrompt(firstPromptAt)
  const actionAt = firstPromptAt + 1000
  await recordRatingPromptAction(action, actionAt)
  const interval = action === 'later' ? FOURTEEN_DAYS_MS : SIX_WEEKS_MS
  const state = await Storage.getRatingPrompt()
  expect(shouldShowPrompt(state, actionAt + interval - 1)).toBe(false)
  expect(shouldShowPrompt(state, actionAt + interval)).toBe(true)
})

it('starts a later interval as soon as the prompt opens, even if the app closes without an action', async () => {
  const results = await Promise.all([
    checkAndRecordRatingPrompt(firstPromptAt),
    checkAndRecordRatingPrompt(firstPromptAt),
  ])
  expect(results).toEqual([true, false])
  expect(await checkAndRecordRatingPrompt(firstPromptAt + 1)).toBe(false)
  expect(await checkAndRecordRatingPrompt(firstPromptAt + FOURTEEN_DAYS_MS)).toBe(true)
})

it('retains the rating schedule through account cleanup', async () => {
  await Storage.setAuth({ username: 'test' })
  await recordRatingPromptAction('support', firstPromptAt)
  const previous = await Storage.getRatingPrompt()
  await clearAccountStorage()
  expect(await Storage.getAuth()).toBeNull()
  expect(await Storage.getRatingPrompt()).toEqual(previous)
  expect(await checkAndRecordRatingPrompt(firstPromptAt + FOURTEEN_DAYS_MS)).toBe(false)
  expect(await checkAndRecordRatingPrompt(firstPromptAt + SIX_WEEKS_MS)).toBe(true)
})

it('retains the legacy AsyncStorage schedule while removing legacy account data', async () => {
  const legacyState = { installedAt, lastPromptedAt: firstPromptAt, lastAction: 'later' }
  await AsyncStorage.setItem('ratingPrompt', JSON.stringify(legacyState))
  await AsyncStorage.setItem('auth', JSON.stringify({ username: 'test' }))
  await clearAccountStorage()
  expect(await AsyncStorage.getItem('auth')).toBeNull()
  expect(await Storage.getRatingPrompt()).toEqual(legacyState)
  expect(await checkAndRecordRatingPrompt(firstPromptAt + SEVEN_DAYS_MS)).toBe(false)
})
