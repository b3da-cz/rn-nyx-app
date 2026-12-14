import { loadDiscussionPage, writeDiscussionPage } from '../src/discussions/discussionPageCache'
import {
  applyMeasuredPostHeight,
  applyMeasuredPostHeights,
  copyDiscussionPosts,
  discussionItemLayout,
  discussionPostOffset,
  withDiscussionUnreadFlags,
} from '../src/discussions/discussionPostLayout'
import { invalidateDiscussionCache, readCachedDiscussion } from '../src/lib/discussionCacheIo'
import { clearAccountStorage, settingsGeneration } from '../src/settings/persistence'
import {
  discussionContentPublished, discussionLoadFinished, discussionLoadProgressed, discussionLoadStarted,
  discussionOlderPageRecorded, discussionPageClosed, discussionPageOpened, discussionPostChanged, selectDiscussionPage,
} from '../src/store/discussionPages'
import { sessionPhaseChanged } from '../src/store/session'
import { createAppStore } from '../src/store/store'

jest.mock('@react-navigation/native', () => ({}))

const main = 'discussion:15:main'
const nested = 'discussion:15:nested'
const older = { scope: main, id: 'older' }
const filtered = { scope: main, id: 'filtered' }
const nestedRequest = { scope: nested, id: 'replies' }

it('shrinks an overestimated image post and updates the following offsets without mutating the previous page', () => {
  const posts = [
    { id: 1, parsed: { height: 100, offset: 100 } },
    { id: 2, parsed: { height: 1560, offset: 1660, images: [{ width: 1080, height: 2400 }] } },
    { id: 3, parsed: { height: 200, offset: 1860 } },
  ]

  const resized = applyMeasuredPostHeight(posts, '2', 780)
  expect(resized.map(post => post.parsed.offset)).toEqual([100, 880, 1080])
  expect(resized[1].parsed.height).toBe(780)
  expect(posts[1].parsed.height).toBe(1560)
  expect(applyMeasuredPostHeight(resized, 2, 781)).toBe(resized)
  expect(applyMeasuredPostHeight(resized, 2, 820)[2].parsed.offset).toBe(1120)
  expect(applyMeasuredPostHeight(resized, 3, 140)).toBe(resized)
})

it('grows plain posts, shrinks markdown and event posts, and batches height updates', () => {
  const posts = [
    { id: 1, content: 'plain text', parsed: { height: 100, offset: 100 } },
    { id: 2, content: '## Heading\n\n- item 1\n- item 2', parsed: { height: 420, offset: 520 } },
    { id: 3, content_raw: { type: 'event', data: { discussion_id: 9 } }, parsed: { height: 300, offset: 820 } },
    { id: 4, content: 'target', parsed: { height: 150, offset: 970 } },
  ]

  const resized = applyMeasuredPostHeights(posts, new Map([
    ['1', 160],
    ['2', 260],
    ['3', 210],
  ]))
  expect(resized.map(post => post.parsed.height)).toEqual([160, 260, 210, 150])
  expect(resized.map(post => post.parsed.offset)).toEqual([160, 420, 630, 780])
  expect(discussionPostOffset(resized, 4)).toBe(630)
})

it('includes the event detail ListHeaderComponent height in item layouts and gallery return scroll offsets', () => {
  const posts = [
    { id: 10, parsed: { height: 120, offset: 120 } },
    { id: 11, parsed: { height: 240, offset: 360 } },
    { id: 12, parsed: { height: 180, offset: 540 } },
  ]

  expect(discussionPostOffset(posts, 10, 650)).toBe(650)
  expect(discussionPostOffset(posts, 11, 650)).toBe(770)
  expect(discussionPostOffset(posts, 12, 650)).toBe(1010)
  expect(discussionPostOffset(posts, 12, 0)).toBe(360)
  expect(discussionPostOffset(posts, 12, -50)).toBe(360)
  expect(discussionPostOffset(posts, 999, 650)).toBeNull()

  expect(discussionItemLayout(posts, 0, 650)).toEqual({ length: 120, offset: 650, index: 0 })
  expect(discussionItemLayout(posts, 1, 650)).toEqual({ length: 240, offset: 770, index: 1 })
  expect(discussionItemLayout(posts, 2, 0)).toEqual({ length: 180, offset: 360, index: 2 })
})

it('keeps requests and posts independent across two routes for the same discussion', () => {
  const store = createAppStore()
  const page = (scope: string) => selectDiscussionPage(store.getState(), scope)
  store.dispatch(discussionPageOpened({ scope: main, discussionId: '15' }))
  store.dispatch(discussionPageOpened({ scope: nested, discussionId: '15' }))
  store.dispatch(discussionLoadStarted(older))
  store.dispatch(discussionLoadStarted(nestedRequest))
  store.dispatch(discussionContentPublished({ scope: nested, requestId: nestedRequest.id, posts: [{ id: 33 }] }))
  const nestedPage = page(nested)
  store.dispatch(discussionContentPublished({ scope: main, requestId: older.id, posts: [{ id: 40 }, { id: 39 }] }))
  store.dispatch(discussionOlderPageRecorded({ scope: main, generation: 0, count: 0 }))
  expect(page(main)?.olderEnd.reached).toBe(true)
  expect(page(main)?.posts.map(post => post.id)).toEqual([40, 39])
  expect(page(nested)).toBe(nestedPage)
  expect(page(nested)?.posts.map(post => post.id)).toEqual([33])

  store.dispatch(discussionPageClosed(main))
  expect(page(main)).toBeUndefined()
  expect(page(nested)).toBe(nestedPage)
})

it('ignores page results, progress and pagination from a superseded load or logged-out session', () => {
  const store = createAppStore()
  const page = () => selectDiscussionPage(store.getState(), main)
  store.dispatch(discussionPageOpened({ scope: main, discussionId: '15' }))
  store.dispatch(discussionLoadStarted(older))
  store.dispatch(discussionLoadStarted({ ...filtered, reset: true }))
  const active = page()
  store.dispatch(discussionLoadProgressed({ ...older, event: { id: 'images', done: 3, total: 10 } }))
  store.dispatch(discussionContentPublished({ scope: main, requestId: older.id, posts: [{ id: 39 }] }))
  store.dispatch(discussionLoadFinished(older))
  store.dispatch(discussionOlderPageRecorded({ scope: main, generation: 0, count: 0 }))
  expect(page()).toBe(active)

  store.dispatch(sessionPhaseChanged('signingOut'))
  store.dispatch(discussionContentPublished({ scope: main, requestId: filtered.id, posts: [{ id: 43 }] }))
  store.dispatch(discussionLoadFinished(filtered))
  expect(page()).toBeUndefined()
})

it('can recalculate layouts and unread flags without mutating stored posts', () => {
  const store = createAppStore()
  store.dispatch(discussionPageOpened({ scope: main, discussionId: '15' }))
  store.dispatch(discussionContentPublished({
    scope: main,
    posts: [{ id: 40, new: false, parsed: { height: 100 } }, { id: 39, new: true }],
  }))
  const original = selectDiscussionPage(store.getState(), main)!.posts
  const measured = copyDiscussionPosts(original)
  measured[0].parsed.height = 120
  const updated = withDiscussionUnreadFlags(measured, 39, true)
  expect(updated.map(post => post.new)).toEqual([true, false])
  expect(original.map(post => post.new)).toEqual([false, true])
  expect(original[0].parsed.height).toBe(100)
})

it('updates other open screens and retains mutations when a page request completes', () => {
  const store = createAppStore()
  const posts = [
    { id: 40, rating: 0, parsed: { height: 80, offset: 80 } },
    { id: 39, parsed: { height: 120, offset: 200 } },
    { id: 38, parsed: { height: 100, offset: 300 } },
  ]
  store.dispatch(discussionPageOpened({ scope: main, discussionId: '15' }))
  store.dispatch(discussionPageOpened({ scope: nested, discussionId: '15' }))
  store.dispatch(discussionPageOpened({ scope: 'other', discussionId: '16' }))
  store.dispatch(discussionContentPublished({ scope: main, posts }))
  store.dispatch(discussionContentPublished({ scope: nested, posts: [], header: [posts[0]] }))
  store.dispatch(discussionContentPublished({ scope: 'other', posts }))
  store.dispatch(discussionLoadStarted(older))
  store.dispatch(discussionPostChanged({ discussionId: '15', postId: '40', patch: { rating: 1 } }))
  store.dispatch(discussionPostChanged({ discussionId: '15', postId: 39, patch: null }))
  store.dispatch(discussionContentPublished({ scope: main, requestId: older.id, posts }))
  expect(selectDiscussionPage(store.getState(), main)?.posts).toEqual([
    { id: 40, rating: 1, parsed: { height: 80, offset: 80 } },
    { id: 38, parsed: { height: 100, offset: 180 } },
  ])
  expect(selectDiscussionPage(store.getState(), nested)?.header[0].rating).toBe(1)
  expect(selectDiscussionPage(store.getState(), 'other')?.posts).toBe(posts)
})

describe('discussion page cache', () => {
  beforeEach(async () => {
    await clearAccountStorage()
    await invalidateDiscussionCache()
  })

  it('restores the right page and layout when a request fails offline', async () => {
    const generation = settingsGeneration()
    const post = { id: 39, content: 'older page', parsed: { height: 120 } }
    const response = { discussion_common: { discussion: { id: 15, name_static: 'Test club' } } }
    await writeDiscussionPage(generation, 15, 'older:40', response, [post], undefined, 100)

    const fetch = jest.fn().mockRejectedValue(new Error('Offline'))
    const result = await loadDiscussionPage('15?order=older_than&from_id=40', fetch, true)
    expect(result.fromCache).toBe(true)
    expect(result.pageKey).toBe('older:40')
    expect(result.response.posts.map(item => item.id)).toEqual([39])
    expect(result.cacheEntry?.posts['39'].height).toBe(120)
    await expect(loadDiscussionPage('15?order=older_than&from_id=40', fetch, false)).rejects.toThrow('Offline')
  })

  it('drops account-stale writes and clears the in-memory club cache', async () => {
    const generation = settingsGeneration()
    const write = (id: number) => writeDiscussionPage(generation, id, 'latest', {}, [
      { id: 2, content: 'cached', parsed: { height: 120 } },
    ], undefined, 100)
    await write(15)
    expect(await readCachedDiscussion(15)).not.toBeNull()

    await clearAccountStorage()
    await write(16)
    await invalidateDiscussionCache()
    expect(await readCachedDiscussion(15)).toBeNull()
    expect(await readCachedDiscussion(16)).toBeNull()
  })
})
