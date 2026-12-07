import { Storage } from '../src/lib/Storage'
import type { Nyx } from '../src/lib/Nyx'
import { invalidateFeedCache, updateFeedCache } from '../src/lib/discussionCacheIo'
import { rememberMailPage, rememberNotifications, rememberReminders } from '../src/lib/feedCache'
import { mailFeedKey, selectCustomLists, selectFeed, selectMailConversations, selectMailRecipient } from '../src/store/feeds'
import { loadMail, openMailInbox, refreshLatestMail, selectMailConversation } from '../src/store/mailActions'
import { bindCustomLists } from '../src/store/customReminderBinding'
import { createCustomReminderList, invalidateCustomReminderMemory } from '../src/lib/customReminders'
import { loadReminders, removeReminder } from '../src/store/reminderActions'
import { loadNotifications } from '../src/store/notificationActions'
import { sessionPhaseChanged, type SessionRuntime } from '../src/store/session'
import { createAppStore } from '../src/store/store'

jest.mock('@react-navigation/native', () => ({}))
jest.mock('../src/lib/Parser', () => ({
  preparePosts: async (posts: any[]) => posts.map(post => ({ ...post, parsed: {} })),
  prepareNotifications: async (items: any[]) => items,
}))

const post = (id: number) => ({ id, parsed: {} })
function openFeeds() {
  const api = { getMail: jest.fn(), getNotifications: jest.fn(), getReminders: jest.fn() }
  const client = { api, holdErrors: jest.fn(), releaseErrors: jest.fn() } as unknown as Nyx
  const runtime: SessionRuntime = { client }
  const store = createAppStore(runtime)
  const ids = (key: ReturnType<typeof mailFeedKey>) => selectFeed(store.getState(), key).items.map(item => item.id)
  return { store, client, runtime, ids, ...api }
}

beforeEach(async () => {
  await Storage.removeAll()
  await invalidateFeedCache()
  await invalidateCustomReminderMemory()
})

it('keeps results scoped to each recipient when switching during a request', async () => {
  const { store, client, getMail, ids } = openFeeds()
  let respond = (_value: unknown) => {}
  let started = () => {}
  const pending = new Promise<void>(resolve => { started = resolve })
  getMail.mockImplementationOnce(() => new Promise(resolve => { respond = resolve; started() }))
    .mockResolvedValueOnce({ posts: [post(2)], conversations: [{ username: 'Bob' }] })
  const alice = store.dispatch(selectMailConversation(client, 15, 'Alice'))
  await pending
  await store.dispatch(selectMailConversation(client, 15, 'Bob'))
  respond({ posts: [post(1)], conversations: [{ username: 'Alice' }] })
  await alice

  expect(selectMailRecipient(store.getState())).toBe('Bob')
  expect(ids(mailFeedKey('Alice'))).toEqual([1])
  expect(ids(mailFeedKey('Bob'))).toEqual([2])
  expect(selectMailConversations(store.getState())).toEqual([{ username: 'Bob' }])
})

it('restores an offline conversation and merges older mail without duplicates', async () => {
  await updateFeedCache(store => rememberMailPage(store, 'user:Alice', [{ username: 'Alice' }], [post(3), post(2)]))
  const { store, client, getMail, ids } = openFeeds()
  getMail.mockResolvedValueOnce({ error: 'offline' }).mockResolvedValueOnce({ posts: [post(2), post(1), post(1)] })
  await store.dispatch(selectMailConversation(client, 15, 'Alice'))
  expect(ids(mailFeedKey('Alice'))).toEqual([3, 2])
  const previous = selectFeed(store.getState(), mailFeedKey('Alice')).items[0]
  await store.dispatch(loadMail(client, 15, { older: true }))
  expect(getMail).toHaveBeenLastCalledWith('?user=Alice&order=older_than&from_id=2')
  expect(ids(mailFeedKey('Alice'))).toEqual([3, 2, 1])
  expect(selectFeed(store.getState(), mailFeedKey('Alice')).items[0]).toBe(previous)
})

it('opens and refreshes the inbox from a push while a different conversation is selected', async () => {
  const { store, client, getMail, ids } = openFeeds()
  getMail.mockResolvedValueOnce({ posts: [post(1)] })
    .mockResolvedValueOnce({ posts: [post(1)] })
    .mockResolvedValueOnce({ posts: [post(2), post(1)] })
  await store.dispatch(loadMail(client, 15))
  await store.dispatch(selectMailConversation(client, 15, 'Alice'))
  const refresh = store.dispatch(openMailInbox(client, 15))
  expect(selectMailRecipient(store.getState())).toBe('all')
  await refresh
  expect(getMail.mock.calls).toEqual([[''], ['?user=Alice'], ['']])
  expect(ids(mailFeedKey('all'))).toEqual([2, 1])
})

it('supersedes an older refresh on push and ignores results after logout', async () => {
  const { store, client, runtime, getMail, ids } = openFeeds()
  let respond = (_value: unknown) => {}
  let started = () => {}
  let pending = new Promise<void>(resolve => { started = resolve })
  const defer = () => new Promise(resolve => { respond = resolve; started() })
  getMail.mockImplementationOnce(defer).mockResolvedValueOnce({ posts: [post(2)] })
  const first = store.dispatch(loadMail(client, 15))
  await pending
  await store.dispatch(openMailInbox(client, 15))
  respond({ posts: [post(1)] })
  await first
  expect(ids(mailFeedKey('all'))).toEqual([2])

  pending = new Promise<void>(resolve => { started = resolve })
  getMail.mockImplementationOnce(defer)
  const late = store.dispatch(loadMail(client, 15, { force: true }))
  await pending
  runtime.client = undefined
  store.dispatch(sessionPhaseChanged('signingOut'))
  respond({ posts: [post(3)] })
  await late
  expect(ids(mailFeedKey('all'))).toEqual([])
})

it('refreshes the inbox and selected conversation after a mail write during pagination', async () => {
  const { store, client, getMail, ids } = openFeeds()
  let finishPaging: (posts: ReturnType<typeof post>[]) => void = () => {}
  getMail.mockResolvedValueOnce({ posts: [post(2), post(1)] })
    .mockImplementationOnce(() => new Promise(resolve => { finishPaging = posts => resolve({ posts }) }))
    .mockResolvedValueOnce({ posts: [post(3), post(1)] })
    .mockResolvedValueOnce({ posts: [post(3), post(1)] })

  await store.dispatch(selectMailConversation(client, 15, 'Alice'))
  const paging = store.dispatch(loadMail(client, 15, { older: true }))
  expect(getMail).toHaveBeenLastCalledWith('?user=Alice&order=older_than&from_id=1')
  await store.dispatch(refreshLatestMail(client, 15))
  finishPaging([post(0)])
  await paging

  expect(ids(mailFeedKey('all'))).toEqual([3, 1])
  expect(ids(mailFeedKey('Alice'))).toEqual([3, 1])
})

it('restores notifications offline and replaces the cache view when Nyx responds', async () => {
  await updateFeedCache(store => rememberNotifications(store, [{ data: post(1) }], 2))
  const { store, client, getNotifications } = openFeeds()
  const selected = () => selectFeed(store.getState(), 'notifications')
  getNotifications.mockResolvedValueOnce({ error: 'offline' }).mockResolvedValueOnce({ notifications: [{ data: post(2) }] })
  await store.dispatch(loadNotifications(client, 15))
  expect(selected().items).toEqual([{ data: post(1) }])
  expect(selected().fetching).toBe(false)
  await store.dispatch(loadNotifications(client, 15, true))
  expect(selected().items).toEqual([{ data: post(2) }])
})

it('refreshes reminder feeds separately and keeps offline items when a refresh fails', async () => {
  await updateFeedCache(store => rememberReminders(store, [post(1)], [post(2)]))
  const { store, client, getReminders } = openFeeds()
  getReminders.mockImplementation(async (scope: string) => scope === 'mail' ? { error: 'offline' } : { posts: [post(3)] })
  await Promise.all([
    store.dispatch(loadReminders(client, 15, 'bookmarks')),
    store.dispatch(loadReminders(client, 15, 'reminderMail')),
  ])
  expect(selectFeed(store.getState(), 'bookmarks').items).toEqual([post(3)])
  expect(selectFeed(store.getState(), 'reminderMail').items).toEqual([post(2)])
  store.dispatch(removeReminder(client, 'reminderMail', 2))
  expect(selectFeed(store.getState(), 'reminderMail').items).toEqual([])
})

it('publishes custom lists written by the shared service and detaches the subscription', async () => {
  const { store, client, runtime } = openFeeds()
  const stop = bindCustomLists(client, store.dispatch, runtime)
  const published = new Promise<void>(resolve => {
    const unsubscribe = store.subscribe(() => {
      if (selectCustomLists(store.getState()).length !== 1) return
      unsubscribe()
      resolve()
    })
  })
  const first = await createCustomReminderList('First')
  await published
  expect(selectCustomLists(store.getState())).toEqual([first])
  stop()
  await createCustomReminderList('Second')
  expect(selectCustomLists(store.getState())).toEqual([first])
})
