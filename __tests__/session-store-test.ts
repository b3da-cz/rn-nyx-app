import { RNNotificationBanner } from 'react-native-notification-banner'
import { requestFcmRegistration } from '../src/lib/FCM'
import { Storage } from '../src/lib/Storage'
import { readDiscussionListCache, updateDiscussionListCache } from '../src/lib/discussionCacheIo'
import { NyxEventsApi } from '../src/lib/NyxEventsApi'
import { selectLocalLastReadEntries } from '../src/store/localLastRead'
import { toggleLocalLastRead } from '../src/store/localLastReadActions'
import { createAppStore } from '../src/store/store'
import type { SessionRuntime } from '../src/store/session'
import { bootstrapSession, confirmSession, requestLogin } from '../src/store/sessionActions'

jest.mock('@react-navigation/native', () => ({}))
jest.mock('@bugfender/rn-bugfender', () => ({ Bugfender: { log: jest.fn(), setDeviceKey: jest.fn() } }))
jest.mock('react-native-device-info', () => require('react-native-device-info/jest/react-native-device-info-mock'))
jest.mock('react-native-notification-banner', () => ({ RNNotificationBanner: { Show: jest.fn(), Dismiss: jest.fn() } }))
jest.mock('react-native-document-picker', () => ({}))
jest.mock('@bam.tech/react-native-image-resizer', () => ({}))
jest.mock('react-native-vector-icons/Feather', () => () => null)
jest.mock('../src/lib/FCM', () => ({ requestFcmRegistration: jest.fn() }))
jest.mock('../keys.json', () => ({ gplayTestId: 'tester' }))
const invalidToken = { user: undefined, error: 'Invalid token' }
const pairing = { username: 'first', token: 'device-bearer-token', confirmationCode: 'pairing-code' }
const openStore = () => {
  const runtime: SessionRuntime = {}
  const store = createAppStore(runtime)
  return { store, runtime, phase: () => store.getState().session.phase }
}

function waitForSignOut(store: ReturnType<typeof createAppStore>) {
  return new Promise<void>(resolve => {
    if (store.getState().session.phase === 'signedOut') return resolve()
    const unsubscribe = store.subscribe(() => {
      if (store.getState().session.phase !== 'signedOut') return
      unsubscribe()
      resolve()
    })
  })
}
beforeEach(() => Storage.removeAll())
afterEach(() => {
  jest.restoreAllMocks()
  jest.clearAllMocks()
})
it('bootstraps only once and restores a saved session without a status request', async () => {
  await Storage.setAuth({ ...pairing, isConfirmed: true })
  const { store, runtime, phase } = openStore()
  const context = jest.spyOn(NyxEventsApi.prototype, 'getContext')
  const first = store.dispatch(bootstrapSession())
  expect(store.dispatch(bootstrapSession())).toBe(first)
  await first
  expect(phase()).toBe('signedIn')
  expect(store.dispatch(bootstrapSession())).toBe(first)
  expect(runtime.client?.api.getAuth()).toMatchObject(pairing)
  expect(context).not.toHaveBeenCalled()
  expect(requestFcmRegistration).toHaveBeenCalledTimes(1)
  expect(JSON.stringify(store.getState())).not.toMatch(/device-bearer-token|pairing-code/)
})

it('clears account drafts when startup finds no saved auth', async () => {
  await Storage.setMessageDrafts({ club: { 42: 'Old draft' }, mail: {} })
  const { store, phase } = openStore()
  await store.dispatch(bootstrapSession())
  expect(phase()).toBe('signedOut')
  expect(await Storage.getMessageDrafts()).toBeNull()
})

it('retries a failed auth read without clearing a valid account', async () => {
  await Storage.setAuth({ ...pairing, isConfirmed: true })
  await Storage.setMessageDrafts({ club: { 42: 'Saved draft' }, mail: {} })
  jest.spyOn(Storage, 'getAuth').mockRejectedValueOnce(new Error('Storage unavailable'))
  const { store, phase } = openStore()
  await store.dispatch(bootstrapSession())
  expect(phase()).toBe('signedOut')
  await store.dispatch(requestLogin('another'))
  expect(phase()).toBe('signedIn')
  expect(await Storage.getMessageDrafts()).toEqual({ club: { 42: 'Saved draft' }, mail: {} })
})

it('retries a failed login, restores pending pairing and verifies confirmation before persisting it', async () => {
  const { store, phase } = openStore()
  await store.dispatch(bootstrapSession())
  const createAuth = jest.spyOn(NyxEventsApi.prototype, 'createAuthToken')
    .mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(pairing)

  await store.dispatch(requestLogin('first'))
  expect(phase()).toBe('signedOut')
  const request = store.dispatch(requestLogin(' first '))
  await store.dispatch(requestLogin('another'))
  await request
  expect(createAuth.mock.calls).toEqual([['first'], ['first']])
  expect(phase()).toBe('confirmation')
  const restarted = openStore()
  await restarted.store.dispatch(bootstrapSession())
  expect(restarted.phase()).toBe('confirmation')
  expect(restarted.runtime.client?.username).toBe('first')
  expect(restarted.runtime.client?.api.getAuth().confirmationCode).toBe('pairing-code')
  jest.spyOn(NyxEventsApi.prototype, 'getContext')
    .mockResolvedValueOnce(invalidToken).mockResolvedValueOnce({})
  await restarted.store.dispatch(confirmSession())
  expect(restarted.phase()).toBe('confirmation')
  expect(await Storage.getAuth()).toMatchObject({ isConfirmed: false })
  await restarted.store.dispatch(confirmSession())
  expect(restarted.phase()).toBe('signedIn')
  expect(await Storage.getAuth()).toMatchObject({ isConfirmed: true })
})

it('requires a working tester token and restores the saved tester upgrade format', async () => {
  const { store, phase } = openStore()
  await store.dispatch(bootstrapSession())
  const context = jest.spyOn(NyxEventsApi.prototype, 'getContext')
    .mockResolvedValueOnce(invalidToken).mockResolvedValueOnce({})
  await store.dispatch(requestLogin('tester'))
  expect(context).not.toHaveBeenCalled()
  await store.dispatch(requestLogin('tester', 'invalid-test-token'))
  expect(phase()).toBe('signedOut')
  expect(await Storage.getAuth()).toBeNull()
  await store.dispatch(requestLogin('tester', ' valid-test-token '))
  expect(phase()).toBe('signedIn')
  expect(await Storage.getAuth()).toEqual({ username: 'tester', token: 'valid-test-token', isConfirmed: true })
  await Storage.setAuth({ username: 'tester', token: 'valid-test-token', isConfirmed: false })
  const restarted = openStore()
  await restarted.store.dispatch(bootstrapSession())
  expect(restarted.phase()).toBe('signedIn')
  expect(context).toHaveBeenCalledTimes(2)
})

it('clears the account and detaches the old SDK after acknowledging an invalid token', async () => {
  await Storage.setAuth({ ...pairing, isConfirmed: true })
  await Storage.setFilters(['first-account-filter'])
  await updateDiscussionListCache(() => ({ history: { discussions: [{}], showingRead: true, savedAt: 1 }, bookmarks: null }))
  const { store, runtime } = openStore()
  await store.dispatch(bootstrapSession())
  const oldApi = runtime.client!.api
  const revoke = jest.spyOn(oldApi, 'deleteAuthToken').mockResolvedValue({})
  store.dispatch(toggleLocalLastRead(123, 456, 1))
  oldApi.onContextUpdate.emit({ user: { mail_unread: 7 } })
  expect(store.getState().unreadCounts.mail).toBe(7)

  const signedOut = waitForSignOut(store)
  oldApi.onError.emit('Invalid token')
  await (jest.mocked(RNNotificationBanner.Show).mock.calls[0][0] as { onClick: () => Promise<void> }).onClick()
  await signedOut
  expect(revoke).toHaveBeenCalledTimes(1)
  expect(await Storage.getAuth()).toBeNull()
  expect(store.getState().settings.filters).toEqual([])
  expect((await readDiscussionListCache()).history).toBeNull()
  expect(selectLocalLastReadEntries(store.getState())).toEqual({})
  oldApi.onContextUpdate.emit({ user: { mail_unread: 9 } })
  oldApi.onError.emit('late error')
  expect(store.getState().unreadCounts.mail).toBe(0)
  expect(RNNotificationBanner.Show).toHaveBeenCalledTimes(1)
  jest.spyOn(NyxEventsApi.prototype, 'createAuthToken').mockResolvedValue({ ...pairing, username: 'second' })
  await store.dispatch(requestLogin('second'))
  expect(runtime.client?.api).not.toBe(oldApi)
  expect(runtime.client?.username).toBe('second')
})

it('ignores a pairing request that finishes after logout', async () => {
  const { store, runtime, phase } = openStore()
  await store.dispatch(bootstrapSession())
  let resolveToken: (auth: typeof pairing) => void = () => undefined
  const token = new Promise<typeof pairing>(resolve => { resolveToken = resolve })
  jest.spyOn(NyxEventsApi.prototype, 'createAuthToken').mockReturnValueOnce(token)
  const request = store.dispatch(requestLogin('first'))
  runtime.client!.logout()
  expect(phase()).toBe('signingOut')
  resolveToken(pairing)
  await request
  await waitForSignOut(store)
  expect(await Storage.getAuth()).toBeNull()
})
