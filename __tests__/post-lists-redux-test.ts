import type { Nyx } from '../src/lib/Nyx'
import { searchPosts, loadLastPosts } from '../src/store/postListActions'
import { selectLastPostsFilter, selectPostList, selectSearchQuery } from '../src/store/postLists'
import { revealPostListImage } from '../src/store/postListImages'
import { sessionPhaseChanged, type SessionRuntime } from '../src/store/session'
import { createAppStore } from '../src/store/store'

jest.mock('@react-navigation/native', () => ({}))
jest.mock('../src/lib/Parser', () => ({
  preparePosts: (posts: any[]) => posts.map(post => ({ ...post, parsed: { images: [], height: 100 } })),
}))
jest.mock('../src/lib/LayoutHelper', () => ({
  revealImageInPosts: async (posts: any[]) => {
    posts[0].parsed.height = 200
    return posts
  },
}))

function openLists() {
  const api = { search: jest.fn(), searchV2: jest.fn(), getLastPosts: jest.fn() }
  const client = { api } as unknown as Nyx
  const runtime: SessionRuntime = { client }
  return { store: createAppStore(runtime), ...api, client }
}

it('drops a stale response when the query is cleared or replaced', async () => {
  const { store, client, search } = openLists()
  let respond: (value: unknown) => void = () => {}
  search.mockReturnValueOnce(new Promise(resolve => { respond = resolve }))
    .mockResolvedValueOnce({ exact: [{ username: 'later' }] })
  const first = store.dispatch(searchPosts(client, 15, { kind: 'users', phrase: 'first' }))
  await store.dispatch(searchPosts(client, 15, { kind: 'users', phrase: '' }))
  expect(selectPostList(store.getState(), 'search').isFetching).toBe(false)
  await store.dispatch(searchPosts(client, 15, { kind: 'users', phrase: 'later' }))
  respond({ exact: [{ username: 'first' }] })
  await first
  expect(selectSearchQuery(store.getState())).toEqual({ kind: 'users', phrase: 'later' })
  expect(selectPostList(store.getState(), 'search').sections[0].data).toEqual([{ username: 'later' }])
})

it('deduplicates pages, preserves earlier rows and reveals images with immutable updates', async () => {
  const { store, client, search, searchV2 } = openLists()
  search.mockResolvedValue({ posts: [{ id: 3 }, { id: 2 }] })
  searchV2.mockResolvedValueOnce({ posts: [{ id: 3 }] }).mockResolvedValue({ posts: [{ id: 2 }, { id: 1 }] })
  await store.dispatch(searchPosts(client, 15, { kind: 'posts', phrase: 'query' }))
  const current = () => selectPostList(store.getState(), 'search')
  const row = current().posts[0]
  await store.dispatch(searchPosts(client, 15, undefined, true))
  expect(searchV2).toHaveBeenLastCalledWith({ text: 'query', order: 'older_than', fromId: 2 })
  expect(current().posts.map(post => post.id)).toEqual([3, 2, 1])
  expect(current().posts[0]).toBe(row)
  await store.dispatch(searchPosts(client, 15, undefined, true))
  expect(current().postsEnd).toBe(true)
  await store.dispatch(revealPostListImage(client, 'search', current().id, {}, 15))
  expect(current().posts[0].parsed.height).toBe(200)
  expect(row.parsed.height).toBe(100)
})

it('shows the latest rating filter and ignores data from the previous filter', async () => {
  const { store, client, getLastPosts } = openLists()
  let respond: (value: unknown) => void = () => {}
  getLastPosts.mockReturnValueOnce(new Promise(resolve => { respond = resolve }))
    .mockResolvedValueOnce({ posts: [{ id: 5 }] })
  const first = store.dispatch(loadLastPosts(client, 15))
  const filter = { minRating: 0, isRatedByFriends: false, isRatedByMe: true }
  await store.dispatch(loadLastPosts(client, 15, true, filter))
  respond({ posts: [{ id: 2 }] })
  await first
  await store.dispatch(loadLastPosts(client, 15))
  expect(getLastPosts.mock.calls).toEqual([[0, false, false], [0, false, true]])
  expect(selectLastPostsFilter(store.getState())).toEqual(filter)
  expect(selectPostList(store.getState(), 'lastPosts').posts.map(post => post.id)).toEqual([5])
  store.dispatch(sessionPhaseChanged('signingOut'))
  expect(selectPostList(store.getState(), 'lastPosts').posts).toEqual([])
})
