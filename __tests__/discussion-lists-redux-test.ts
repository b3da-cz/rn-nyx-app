import { readDiscussionListCache } from '../src/lib/discussionCacheIo'
import { consumeLocalLastRead, toggleLocalLastRead } from '../src/store/localLastReadActions'
import { runSettingsOperation } from '../src/settings/persistence'
import type { Nyx } from '../src/lib/Nyx'
import { cycleBookmarkFilter, toggleBookmarkCategory } from '../src/discussions/listPreferences'
import { selectVisibleBookmarkSections, selectVisibleHistory } from '../src/discussions/listSelectors'
import { loadDiscussionList } from '../src/store/discussionListActions'
import { discussionVisited, selectDiscussionList, selectDiscussionListsLastVisited } from '../src/store/discussionLists'
import { sessionPhaseChanged, type SessionRuntime } from '../src/store/session'
import { hydrateSettings, saveSettings } from '../src/store/settingsActions'
import { createAppStore } from '../src/store/store'
import { Storage } from '../src/lib/Storage'

jest.mock('@react-navigation/native', () => ({}))
jest.mock('../src/lib/discussionCacheIo', () => ({
  readDiscussionListCache: jest.fn(),
  updateDiscussionListCache: jest.fn(),
}))
jest.mock('../src/lib/Parser', () => ({
  recountDiscussionList: (rows: any[]) => rows.map(row => ({ ...row, unreadPostCount: row.new_posts_count || 0 })),
}))

const row = (id: number, unread = 0) => ({ discussion_id: id, new_posts_count: unread })
const group = (...rows: ReturnType<typeof row>[]) => ({ category: { category_name: 'Category' }, bookmarks: rows })
function openLists() {
  const getHistory = jest.fn()
  const getBookmarks = jest.fn()
  const client = { api: { getHistory, getBookmarks }, holdErrors: jest.fn(), releaseErrors: jest.fn() } as unknown as Nyx
  const runtime: SessionRuntime = { client }
  return { store: createAppStore(runtime), runtime, client, getHistory, getBookmarks }
}

beforeEach(async () => {
  jest.mocked(readDiscussionListCache).mockReset().mockResolvedValue({ history: null, bookmarks: null })
  await runSettingsOperation(async () => {})
  await Storage.removeAll()
})

it('shows disk data while loading, replaces it from Nyx and deduplicates repeated focus', async () => {
  jest.mocked(readDiscussionListCache).mockResolvedValue({
    history: { discussions: [row(1)], showingRead: true, savedAt: 100 },
    bookmarks: null,
  })
  const { store, client, getHistory } = openLists()
  let respond: (value: unknown) => void = () => {}
  getHistory.mockReturnValue(new Promise(resolve => { respond = resolve }))
  const cached = new Promise<void>(resolve => {
    const stop = store.subscribe(() => {
      if (!selectVisibleHistory(store.getState()).length) return
      stop()
      resolve()
    })
  })
  const fetch = store.dispatch(loadDiscussionList(client, 'history'))
  await cached
  expect(selectVisibleHistory(store.getState())[0].discussion_id).toBe(1)
  await store.dispatch(loadDiscussionList(client, 'history'))
  respond({ discussions: [row(2)] })
  await fetch
  await store.dispatch(loadDiscussionList(client, 'history'))
  expect(getHistory).toHaveBeenCalledTimes(1)
  expect(selectVisibleHistory(store.getState())[0].discussion_id).toBe(2)
})

it('keeps an empty history fresh and restores disk data if a broader read fails', async () => {
  jest.mocked(readDiscussionListCache).mockResolvedValue({
    history: { discussions: [row(4)], showingRead: true, savedAt: 100 },
    bookmarks: null,
  })
  const { store, client, getHistory } = openLists()
  await store.dispatch(saveSettings({ isShowingReadOnLists: false }))
  getHistory.mockResolvedValueOnce({ discussions: [] }).mockRejectedValueOnce(new Error('offline'))
  await store.dispatch(loadDiscussionList(client, 'history'))
  await store.dispatch(loadDiscussionList(client, 'history'))
  expect(getHistory.mock.calls).toEqual([[false]])
  expect(selectVisibleHistory(store.getState())).toEqual([])

  await store.dispatch(saveSettings({ isShowingReadOnLists: true }))
  await store.dispatch(loadDiscussionList(client, 'history'))
  expect(getHistory.mock.calls).toEqual([[false], [true]])
  expect(selectVisibleHistory(store.getState()).map(discussion => discussion.discussion_id)).toEqual([4])
  expect(client.releaseErrors).toHaveBeenLastCalledWith(true)
})

it('ignores a response superseded by a coverage change and drops results on logout', async () => {
  const { store, client, runtime, getHistory } = openLists()
  await store.dispatch(saveSettings({ isDiscussionCacheEnabled: false }))
  let respond: (value: unknown) => void = () => {}
  let started: () => void = () => {}
  const initial = new Promise<void>(resolve => { started = resolve })
  const defer = () => new Promise(resolve => {
    respond = resolve
    started()
  })
  getHistory.mockImplementationOnce(defer).mockResolvedValueOnce({ discussions: [row(2, 2)] })
  const first = store.dispatch(loadDiscussionList(client, 'history'))
  await initial
  await store.dispatch(saveSettings({ isShowingReadOnLists: false }))
  await store.dispatch(loadDiscussionList(client, 'history'))
  respond({ discussions: [row(1, 1)] })
  await first
  expect(getHistory.mock.calls).toEqual([[true], [false]])
  expect(selectVisibleHistory(store.getState())[0].discussion_id).toBe(2)

  const pending = new Promise<void>(resolve => { started = resolve })
  getHistory.mockImplementationOnce(defer)
  const late = store.dispatch(loadDiscussionList(client, 'history', true))
  await pending
  runtime.client = undefined
  store.dispatch(sessionPhaseChanged('signingOut'))
  respond({ discussions: [row(3, 3)] })
  await late
  expect(selectDiscussionList(store.getState(), 'history').data.rows).toEqual([])
})

it('refreshes fresh lists when a discussion was visited and clears that signal on logout', async () => {
  const { store, client, getHistory, getBookmarks } = openLists()
  getHistory.mockResolvedValue({ discussions: [row(1)] })
  getBookmarks.mockResolvedValue({ bookmarks: [group(row(1))] })
  const loadLists = () => Promise.all([
    store.dispatch(loadDiscussionList(client, 'history')),
    store.dispatch(loadDiscussionList(client, 'bookmarks')),
  ])
  await loadLists()
  await loadLists()
  expect(getHistory).toHaveBeenCalledTimes(1)
  expect(getBookmarks).toHaveBeenCalledTimes(1)

  const lastFetch = Math.max(...(['history', 'bookmarks'] as const).map(kind => selectDiscussionList(store.getState(), kind).fetchedAt))
  store.dispatch(discussionVisited(lastFetch + 1))
  await loadLists()
  expect(getHistory).toHaveBeenCalledTimes(2)
  expect(getBookmarks).toHaveBeenCalledTimes(2)

  store.dispatch(sessionPhaseChanged('signingOut'))
  expect(selectDiscussionListsLastVisited(store.getState())).toBe(0)
})

it('derives bookmark filtering and local unread marks, and restores an all-collapsed choice', async () => {
  const { store, client, getBookmarks } = openLists()
  await store.dispatch(saveSettings({ isShowingReadOnLists: false, isDiscussionCacheEnabled: false }))
  await Storage.setLocalLastReadStore({ 2: { postId: 98, unreadCount: 1 } })
  getBookmarks.mockResolvedValue({ bookmarks: [group(row(1), row(2), row(3, 2))] })
  await store.dispatch(loadDiscussionList(client, 'bookmarks'))
  expect(getBookmarks).toHaveBeenCalledWith(true)
  const sections = () => selectVisibleBookmarkSections(store.getState())
  expect(sections()[0].data.map(item => item.discussion_id)).toEqual([2, 3])
  await store.dispatch(cycleBookmarkFilter('Category'))
  await store.dispatch(cycleBookmarkFilter('Category'))
  expect(sections()[0].data.map(item => item.discussion_id)).toEqual([1])
  await store.dispatch(toggleBookmarkCategory('Category', ['Category']))
  expect(sections()[0]).toMatchObject({ expanded: false, data: [] })
  const restarted = createAppStore({ client })
  await restarted.dispatch(hydrateSettings())
  await restarted.dispatch(loadDiscussionList(client, 'bookmarks'))
  expect(selectVisibleBookmarkSections(restarted.getState())[0].expanded).toBe(false)
})

it('updates both lists immediately without a list response when a local mark changes', async () => {
  const { store, client, getHistory, getBookmarks } = openLists()
  getHistory.mockResolvedValue({ discussions: [row(1), row(2)] })
  getBookmarks.mockResolvedValue({ bookmarks: [group(row(1), row(2))] })
  await Promise.all([
    store.dispatch(loadDiscussionList(client, 'history')),
    store.dispatch(loadDiscussionList(client, 'bookmarks')),
  ])
  await store.dispatch(saveSettings({ isShowingReadOnLists: false }))
  expect(selectVisibleHistory(store.getState())).toEqual([])
  const history = () => selectVisibleHistory(store.getState())
  const bookmarks = () => selectVisibleBookmarkSections(store.getState())[0].data

  store.dispatch(toggleLocalLastRead(2, 98, 2))
  expect(history()).toMatchObject([{ discussion_id: 2, last_seen_post_id: 98, localUnreadCount: 2 }])
  expect(bookmarks()).toMatchObject([{ discussion_id: 2, last_seen_post_id: 98, localUnreadCount: 2 }])

  expect(store.dispatch(consumeLocalLastRead(2))).toBe(98)
  expect(history()).toEqual([])
  expect(bookmarks()).toEqual([])
  expect(getHistory).toHaveBeenCalledTimes(1)
  expect(getBookmarks).toHaveBeenCalledTimes(1)
})
