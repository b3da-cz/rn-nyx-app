import { applyLocalLastReadToDiscussions, isLocalLastReadEnabled, normalizeLocalLastRead } from '../src/lib/localLastRead'
import { Storage } from '../src/lib/Storage'
import { clearAccountStorage, runSettingsOperation } from '../src/settings/persistence'
import { selectHasLocalLastRead, selectLocalLastReadEntries } from '../src/store/localLastRead'
import { consumeLocalLastRead, hydrateLocalLastRead, toggleLocalLastRead } from '../src/store/localLastReadActions'
import { sessionPhaseChanged } from '../src/store/session'
import { saveSettings } from '../src/store/settingsActions'
import { createAppStore } from '../src/store/store'

jest.mock('@react-navigation/native', () => ({}))

const flushWrites = () => runSettingsOperation(async () => {})
const entries = (store: ReturnType<typeof createAppStore>) => selectLocalLastReadEntries(store.getState())

beforeEach(async () => {
  await clearAccountStorage()
})

it('normalizes both the old numeric format and the current record', () => {
  expect(normalizeLocalLastRead(null)).toEqual({})
  expect(normalizeLocalLastRead('invalid')).toEqual({})
  expect(normalizeLocalLastRead({
    '100': 500,
    '200': { postId: '600', unreadCount: 5 },
    '300': 0,
    '400': -5,
    '500': 'not-a-number',
  })).toEqual({
    '100': { postId: 500, unreadCount: 1 },
    '200': { postId: 600, unreadCount: 5 },
  })
})

it('hydrates legacy data once per store, even when two screens open together', async () => {
  const read = jest.spyOn(Storage, 'getLocalLastReadStore').mockResolvedValue({ '100': 500 })
  const store = createAppStore()
  try {
    await Promise.all([store.dispatch(hydrateLocalLastRead()), store.dispatch(hydrateLocalLastRead())])
    expect(read).toHaveBeenCalledTimes(1)
    expect(entries(store)['100']).toEqual({ postId: 500, unreadCount: 1 })
  } finally {
    read.mockRestore()
  }
})

it('toggles, replaces and consumes a mark only once, preserving marks from other discussions', async () => {
  const store = createAppStore()
  await store.dispatch(hydrateLocalLastRead())
  expect(store.dispatch(toggleLocalLastRead(123, 4567, 4))).toEqual({ postId: 4567, unreadCount: 4 })
  expect(selectHasLocalLastRead(store.getState())).toBe(true)
  expect(store.dispatch(toggleLocalLastRead('123', '4567', 4))).toBeNull()
  expect(selectHasLocalLastRead(store.getState())).toBe(false)

  store.dispatch(toggleLocalLastRead(123, 100, 2))
  store.dispatch(toggleLocalLastRead(123, 200, 7))
  store.dispatch(toggleLocalLastRead(321, 500, 6))
  expect(store.dispatch(consumeLocalLastRead('123'))).toBe(200)
  expect(store.dispatch(consumeLocalLastRead(123))).toBeNull()
  expect(entries(store)).toEqual({ '321': { postId: 500, unreadCount: 6 } })
  await flushWrites()

  const restarted = createAppStore()
  await restarted.dispatch(hydrateLocalLastRead())
  expect(entries(restarted)).toEqual({ '321': { postId: 500, unreadCount: 6 } })
})

it('preserves marks while the feature is disabled', async () => {
  expect(isLocalLastReadEnabled(undefined)).toBe(true)
  expect(isLocalLastReadEnabled({})).toBe(true)
  const store = createAppStore()
  await store.dispatch(hydrateLocalLastRead())
  store.dispatch(toggleLocalLastRead(100, 555, 5))
  await store.dispatch(saveSettings({ isLocalLastReadEnabled: false }))
  expect(selectHasLocalLastRead(store.getState())).toBe(false)
  expect(store.dispatch(toggleLocalLastRead(100, 555, 0))).toBeUndefined()
  expect(store.dispatch(consumeLocalLastRead(100))).toBeNull()
  await store.dispatch(saveSettings({ isLocalLastReadEnabled: true }))
  expect(store.dispatch(consumeLocalLastRead(100))).toBe(555)
})

it('applies local badges separately from server counts and restores the original jump target', () => {
  const serverRows = [
    { discussion_id: 100, last_seen_post_id: 560, unreadPostCount: 10, new_images_count: 1 },
    { discussion_id: 101, last_seen_post_id: null, unreadPostCount: 0 },
  ]
  const marks = { '100': { postId: 555, unreadCount: 5 }, '101': { postId: 123, unreadCount: 1 } }
  const updated = applyLocalLastReadToDiscussions(serverRows, marks, true)
  expect(updated[0]).toMatchObject({ last_seen_post_id: 555, unreadPostCount: 10, new_images_count: 1, localUnreadCount: 5 })
  expect(updated[1]).toMatchObject({ last_seen_post_id: 123, unreadPostCount: 0, localUnreadCount: 1 })
  expect(applyLocalLastReadToDiscussions(updated, {}, true)).toEqual(serverRows)
  expect(applyLocalLastReadToDiscussions(updated, marks, false)).toEqual(serverRows)
})

it('waits for a successful load before allowing writes over saved marks', async () => {
  const store = createAppStore()
  const read = jest.spyOn(Storage, 'getLocalLastReadStore')
    .mockRejectedValueOnce(new Error('Temporarily unavailable'))
    .mockResolvedValueOnce({ '123': 4567 })
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  try {
    expect(await store.dispatch(hydrateLocalLastRead())).toBe(false)
    expect(store.dispatch(toggleLocalLastRead(123, 5000, 2))).toBeUndefined()
    expect(await store.dispatch(hydrateLocalLastRead())).toBe(true)
    expect(entries(store)['123']).toEqual({ postId: 4567, unreadCount: 1 })
  } finally {
    read.mockRestore()
    warn.mockRestore()
  }
})

it('ignores disk reads and pending writes after logout', async () => {
  const store = createAppStore()
  let openDisk = (_raw: unknown) => {}
  let started = () => {}
  const ready = new Promise<void>(resolve => { started = resolve })
  const read = jest.spyOn(Storage, 'getLocalLastReadStore').mockImplementationOnce(() =>
    new Promise(resolve => { openDisk = resolve; started() }),
  )
  try {
    const pending = store.dispatch(hydrateLocalLastRead())
    await ready
    const clearing = clearAccountStorage()
    store.dispatch(sessionPhaseChanged('signingOut'))
    openDisk({ '100': 555 })
    expect(await pending).toBe(false)
    await clearing
    expect(entries(store)).toEqual({})
  } finally {
    read.mockRestore()
  }

  const other = createAppStore()
  await other.dispatch(hydrateLocalLastRead())
  const write = jest.spyOn(Storage, 'setLocalLastReadStore')
  try {
    other.dispatch(toggleLocalLastRead(100, 555, 3))
    const clearing = clearAccountStorage()
    other.dispatch(sessionPhaseChanged('signingOut'))
    await clearing
    expect(write).not.toHaveBeenCalled()
    expect(await Storage.getLocalLastReadStore()).toBeNull()
  } finally {
    write.mockRestore()
  }
})
