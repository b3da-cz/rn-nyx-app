import { Storage } from '../src/lib/Storage'
import { getAppLanguage } from '../src/lib/Strings'
import { requestFcmRegistration } from '../src/lib/FCM'
import type { Nyx } from '../src/lib/Nyx'
import { initialSettings } from '../src/settings/config'
import { clearAccountStorage, getLlmCredentials } from '../src/settings/persistence'
import { subscribeAccountFcm } from '../src/store/fcmSettings'
import { selectSettings } from '../src/store/settings'
import { hydrateSettings, saveFilters, saveSettings } from '../src/store/settingsActions'
import { createAppStore } from '../src/store/store'

jest.mock('@react-navigation/native', () => ({}))
jest.mock('../src/lib/FCM', () => ({ requestFcmRegistration: jest.fn() }))

beforeEach(async () => {
  await Storage.setConfig({})
  await Storage.setFilters([])
  await Storage.setBlockedUsers([])
})

afterEach(() => {
  jest.restoreAllMocks()
})

it('migrates existing preferences and keeps credentials outside Redux', async () => {
  await Storage.setConfig({
    language: 'en',
    openRouterApiKey: 'legacy-key',
    selectedLlmModel: 'legacy-model',
    fcmToken: 'device-token',
    isFetchProgressEnabled: false,
    themeOptions: { baseFontSize: 17 },
  })
  await Storage.setFilters(['phrase'])
  await Storage.setBlockedUsers(['user'])
  const store = createAppStore()
  const config = await store.dispatch(hydrateSettings())

  expect(config.llmProvider).toBe('openrouter')
  expect(config.llmModels?.openrouter?.id).toBe('legacy-model')
  expect(config.fetchProgress).toBe('off')
  expect(config.themeOptions).toEqual({ ...initialSettings.themeOptions, baseFontSize: 17 })
  expect(getAppLanguage()).toBe('en')
  expect(getLlmCredentials().openRouterApiKey).toBe('legacy-key')
  expect(JSON.stringify(store.getState())).not.toMatch(/legacy-key|device-token/)
  expect(store.getState().settings).toMatchObject({ filters: ['phrase'], blockedUsers: ['user'] })
  expect(await Storage.getConfig()).toMatchObject({ llmProviderChosen: true, fcmToken: 'device-token' })
})

it('merges concurrent theme, language and FCM changes and rehydrates them after restart', async () => {
  await Storage.setConfig(initialSettings)
  const store = createAppStore()
  await store.dispatch(hydrateSettings())
  const { themeOptions } = selectSettings(store.getState())
  jest.mocked(requestFcmRegistration).mockResolvedValueOnce({ fcmToken: 'device-token', isFCMSubscribed: true })

  await Promise.all([
    store.dispatch(subscribeAccountFcm({} as Nyx)),
    store.dispatch(saveSettings({ language: 'cs' })),
  ])
  expect(selectSettings(store.getState()).themeOptions).toBe(themeOptions)
  await Promise.all([
    store.dispatch(saveSettings(current => ({ themeOptions: { ...current.themeOptions, baseFontSize: 19 } }))),
    store.dispatch(saveSettings(current => ({ themeOptions: { ...current.themeOptions, baseBlockSize: 16 } }))),
  ])

  const restarted = createAppStore()
  const loaded = await restarted.dispatch(hydrateSettings())
  expect(loaded).toMatchObject({ language: 'cs', isFCMSubscribed: true, themeOptions: { baseFontSize: 19, baseBlockSize: 16 } })
  expect(loaded).not.toHaveProperty('fcmToken')
  expect(await Storage.getConfig()).toHaveProperty('fcmToken', 'device-token')
})

it.each(['getFilters', 'getBlockedUsers'] as const)('loads the fingerprint setting when %s fails', async read => {
  await Storage.setConfig({ isFingerprintLockEnabled: true })
  await Storage.setFilters(['phrase'])
  await Storage.setBlockedUsers(['user'])
  jest.spyOn(console, 'warn').mockImplementation(() => undefined)
  jest.spyOn(Storage, read).mockRejectedValueOnce(new Error('read failed'))

  const store = createAppStore()
  const config = await store.dispatch(hydrateSettings())

  expect(config).toMatchObject({ isLoaded: true, isFingerprintLockEnabled: true })
  expect(store.getState().settings).toMatchObject({
    filters: read === 'getFilters' ? [] : ['phrase'],
    blockedUsers: read === 'getBlockedUsers' ? [] : ['user'],
  })
})

it('keeps the current configuration on a read or write failure and accepts a later save', async () => {
  const store = createAppStore()
  await store.dispatch(hydrateSettings())
  jest.spyOn(console, 'warn').mockImplementation(() => undefined)
  jest.spyOn(Storage, 'getConfig').mockRejectedValueOnce(new Error('read failed'))
  jest.spyOn(Storage, 'setConfig').mockRejectedValueOnce(new Error('write failed'))

  expect(await store.dispatch(saveSettings({ theme: 'dark' }))).toBe(false)
  expect(await store.dispatch(saveSettings({ theme: 'dark' }))).toBe(false)
  expect(selectSettings(store.getState()).theme).toBe('system')
  expect(await store.dispatch(saveSettings({ theme: 'light' }))).toBe(true)
  expect(selectSettings(store.getState()).theme).toBe('light')
})

it('recovers from a partial filter write and persists the next change', async () => {
  const store = createAppStore()
  await Storage.setFilters(['previous'])
  await store.dispatch(hydrateSettings())
  jest.spyOn(console, 'warn').mockImplementation(() => undefined)
  jest.spyOn(Storage, 'setBlockedUsers').mockRejectedValueOnce(new Error('write failed'))

  expect(await store.dispatch(saveFilters(['changed'], ['user']))).toBe(false)
  expect(await Storage.getFilters()).toEqual(['previous'])
  expect(store.getState().settings.filters).toEqual(['previous'])
  expect(await store.dispatch(saveFilters(['changed'], ['user']))).toBe(true)
  expect(store.getState().settings).toMatchObject({ filters: ['changed'], blockedUsers: ['user'] })
})

it('discards an FCM update that finishes after account storage is cleared', async () => {
  const store = createAppStore()
  await store.dispatch(hydrateSettings())
  type Registration = Awaited<ReturnType<typeof requestFcmRegistration>>
  let finishRegistration: (result: Registration) => void = () => undefined
  jest.mocked(requestFcmRegistration).mockReturnValueOnce(new Promise(resolve => { finishRegistration = resolve }))
  jest.spyOn(Storage, 'removeAll').mockResolvedValueOnce(undefined)
  const registration = store.dispatch(subscribeAccountFcm({} as Nyx))
  await Promise.resolve()

  await clearAccountStorage()
  finishRegistration({ fcmToken: 'stale-token', isFCMSubscribed: true })
  await registration
  expect(selectSettings(store.getState()).isFCMSubscribed).toBe(false)
  expect(await Storage.getConfig()).not.toHaveProperty('fcmToken')
})
