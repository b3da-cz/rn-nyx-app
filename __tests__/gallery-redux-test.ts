import { listenToDiscussionGallery } from '../src/discussions/discussionGallery'
import { revealFeedImage } from '../src/feeds/feedImages'
import type { Nyx } from '../src/lib/Nyx'
import { showGallery } from '../src/routes/showGallery'
import { emptyDiscussionPage } from '../src/store/discussionPages'
import { galleryRemoved, selectGallery, type GalleryImage } from '../src/store/gallery'
import { rateGalleryImage, returnFromGallery, viewGalleryImage } from '../src/store/galleryActions'
import { revealPostListImage } from '../src/store/postListImages'
import { sessionPhaseChanged, type SessionRuntime } from '../src/store/session'
import { createAppStore } from '../src/store/store'

jest.mock('@react-navigation/native', () => ({}))
jest.mock('../src/feeds/feedImages', () => ({ revealFeedImage: jest.fn(() => () => Promise.resolve()) }))
jest.mock('../src/store/postListImages', () => ({ revealPostListImage: jest.fn(() => () => Promise.resolve()) }))

const images: GalleryImage[] = [
  { id: 'image-a', url: 'https://example.com/a.jpg', src: 'https://example.com/a.jpg', postId: 10, discussionId: 5 },
  { id: 'image-b', url: 'https://example.com/b.jpg', src: 'https://example.com/b.jpg', postId: 20, discussionId: 5 },
]

function setup() {
  const ratePost = jest.fn()
  const runtime: SessionRuntime = { client: { ratePost } as unknown as Nyx }
  const store = createAppStore(runtime)
  store.dispatch(sessionPhaseChanged('signedIn'))
  const navigation = { push: jest.fn() }
  const lastId = (): string => navigation.push.mock.lastCall?.[1].galleryId
  return { dispatch: store.dispatch, getState: store.getState, runtime, ratePost, navigation, lastId }
}

function discussionView(scope: string) {
  return {
    props: { scope, readPage: jest.fn(() => emptyDiscussionPage) },
    revealPostImage: jest.fn(() => Promise.resolve()),
    onPostRated: jest.fn(),
    flushImageReveals: jest.fn(() => Promise.resolve()),
    scrollToPostById: jest.fn(),
  }
}

it('navigates by ID and reveals and returns to the last image in the originating discussion', async () => {
  const { dispatch, getState, navigation, lastId } = setup()
  const first = discussionView('discussion-a')
  const second = discussionView('discussion-b')
  let finishReveal!: () => void
  first.flushImageReveals.mockReturnValue(new Promise<void>(resolve => { finishReveal = resolve }))
  listenToDiscussionGallery(dispatch, () => first)
  listenToDiscussionGallery(dispatch, () => second)

  showGallery(dispatch, navigation, { images, imgIndex: 0, source: { type: 'discussion', scope: 'discussion-a' } }, images[0])
  const id = lastId()
  expect(navigation.push).toHaveBeenCalledWith('gallery', { galleryId: id })
  expect(selectGallery(getState(), id)?.images).toEqual(images)
  dispatch(viewGalleryImage(id, 1))
  expect(first.revealPostImage.mock.calls).toEqual(images.map(({ id: imageId, url, src }) => [{ id: imageId, url, src }]))
  expect(second.revealPostImage).not.toHaveBeenCalled()

  dispatch(returnFromGallery(id, 1))
  dispatch(galleryRemoved(id))
  expect(first.scrollToPostById).not.toHaveBeenCalled()
  finishReveal()
  await Promise.resolve()
  expect(first.scrollToPostById).toHaveBeenCalledWith(20)
  expect(second.scrollToPostById).not.toHaveBeenCalled()
  expect(selectGallery(getState(), id)).toBeUndefined()
})

it('preserves the originating feed keys and post-list request ID while swiping', () => {
  const { dispatch, navigation, lastId, runtime } = setup()
  showGallery(dispatch, navigation, {
    images, imgIndex: 0, source: { type: 'feeds', keys: ['reminderMail', 'bookmarks'], fontSize: 15 },
  })
  dispatch(viewGalleryImage(lastId(), 1))
  const image = { id: 'image-b', url: images[1].url, src: images[1].src }
  expect(revealFeedImage).toHaveBeenCalledWith(runtime.client, { key: 'reminderMail' }, image, 15)
  expect(revealFeedImage).toHaveBeenCalledWith(runtime.client, { key: 'bookmarks' }, image, 15)

  showGallery(dispatch, navigation, { images, imgIndex: 1, source: { type: 'postList', kind: 'search', id: 'search-1', fontSize: 14 } })
  dispatch(viewGalleryImage(lastId(), 1))
  expect(revealPostListImage).toHaveBeenCalledWith(runtime.client, 'search', 'search-1', image, 14)
})

it('shares the rating across images of the same post and sends a vote completed after closing to the discussion', async () => {
  const { dispatch, getState, navigation, lastId, ratePost } = setup()
  const view = discussionView('discussion-a')
  listenToDiscussionGallery(dispatch, () => view)
  const samePostImages = [images[0], { ...images[1], postId: 10 }]
  showGallery(dispatch, navigation, { images: samePostImages, imgIndex: 0, source: { type: 'discussion', scope: 'discussion-a' } })
  const id = lastId()
  ratePost.mockResolvedValueOnce({ id: 10, rating: 1, my_rating: 'positive' })
  await dispatch(rateGalleryImage(id, 0, 'positive'))
  expect(selectGallery(getState(), id)?.ratings['10']).toBe('positive')
  let finishVote!: (post: object) => void
  ratePost.mockReturnValueOnce(new Promise(resolve => { finishVote = resolve }))
  const removing = dispatch(rateGalleryImage(id, 1, 'positive'))
  expect(ratePost).toHaveBeenLastCalledWith({ id: 10, discussion_id: 5, my_rating: 'positive' }, 'remove')
  dispatch(galleryRemoved(id))
  finishVote({ id: 10, rating: 0, my_rating: null })
  await removing
  expect(view.onPostRated).toHaveBeenLastCalledWith(expect.objectContaining({ id: 10, rating: 0, my_rating: null }))
  expect(selectGallery(getState(), id)).toBeUndefined()
})

it('clears gallery state on logout and ignores a late rating from the previous account', async () => {
  const { dispatch, getState, runtime, navigation, lastId, ratePost } = setup()
  const view = discussionView('discussion-a')
  listenToDiscussionGallery(dispatch, () => view)
  showGallery(dispatch, navigation, { images, imgIndex: 0, source: { type: 'discussion', scope: 'discussion-a' } })
  const id = lastId()
  let complete!: (post: object) => void
  ratePost.mockReturnValueOnce(new Promise(resolve => { complete = resolve }))
  const rating = dispatch(rateGalleryImage(id, 0, 'positive'))
  runtime.client = undefined
  dispatch(sessionPhaseChanged('signingOut'))
  complete({ id: 10, my_rating: 'positive', rating: 1 })
  await rating
  expect(selectGallery(getState(), id)).toBeUndefined()
  expect(view.onPostRated).not.toHaveBeenCalled()
})
