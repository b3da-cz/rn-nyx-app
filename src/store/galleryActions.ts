import { revealFeedImage } from '../feeds/feedImages'
import {
  galleryDiscussionImageViewed, galleryDiscussionPostRated, galleryDiscussionReturnRequested,
  galleryOpened, galleryRatingChanged, selectGallery, type GalleryEntry, type GalleryImage, type GallerySource,
} from './gallery'
import { revealPostListImage } from './postListImages'
import { selectIsSignedIn, type SessionRuntime } from './session'
import type { AppDispatch, RootState } from './store'

let nextGalleryId = 0
type RevealImage = Pick<GalleryImage, 'id'> & Partial<Pick<GalleryImage, 'src' | 'url'>>

const revealGalleryImage = (source: GallerySource | undefined, image: RevealImage | undefined) =>
  (dispatch: AppDispatch, _getState: () => RootState, { client }: SessionRuntime) => {
    const url = image?.url || image?.src
    if (!client || !source || !url) return
    const target = { url, src: image?.src || url, id: image?.id }
    if (source.type === 'discussion') {
      dispatch(galleryDiscussionImageViewed({ scope: source.scope, image: target }))
    } else if (source.type === 'postList') {
      dispatch(revealPostListImage(client, source.kind, source.id, target, source.fontSize ?? 0))
    } else if (source.type === 'customList') {
      dispatch(revealFeedImage(client, { listId: source.listId }, target, source.fontSize ?? 0))
    } else {
      for (const key of source.keys) dispatch(revealFeedImage(client, { key }, target, source.fontSize ?? 0))
    }
  }

export const openGallery = (entry: Omit<GalleryEntry, 'ratings'>, tappedImage?: RevealImage) =>
  (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    if (!runtime.client || !selectIsSignedIn(getState())) return
    if (tappedImage) dispatch(revealGalleryImage(entry.source, tappedImage))
    if (!entry.images.length) return
    const id = `gallery-${++nextGalleryId}`
    dispatch(galleryOpened({ id, entry }))
    return id
  }

export const viewGalleryImage = (id: string, index: number) => (dispatch: AppDispatch, getState: () => RootState) => {
  const entry = selectGallery(getState(), id)
  if (entry) dispatch(revealGalleryImage(entry.source, entry.images[index]))
}

export const returnFromGallery = (id: string, index: number) => (dispatch: AppDispatch, getState: () => RootState) => {
  const entry = selectGallery(getState(), id)
  const postId = entry?.images[index]?.postId
  if (entry?.source?.type === 'discussion' && postId != null) {
    dispatch(galleryDiscussionReturnRequested({ scope: entry.source.scope, postId }))
  }
}

export const rateGalleryImage = (id: string, index: number, vote: 'positive' | 'negative') =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    const client = runtime.client
    const entry = selectGallery(getState(), id)
    const image = entry?.images[index]
    if (!client || !entry || !image?.postId || image.canBeRated === false) return
    const postId = String(image.postId)
    const rating = entry.ratings[postId] ?? image.myRating
    const post = { id: image.postId, discussion_id: image.discussionId, my_rating: rating }
    const result = await client.ratePost(post, rating?.includes(vote) ? 'remove' : vote)
    if (runtime.client !== client || result?.error) return
    dispatch(galleryRatingChanged({ id, postId, rating: result?.my_rating ?? '' }))
    if (entry.source?.type === 'discussion' && result) {
      const { id: updatedId, my_rating, rating: updatedRating, location } = result
      dispatch(galleryDiscussionPostRated({
        scope: entry.source.scope,
        post: { id: updatedId, my_rating, rating: updatedRating, location },
      }))
    }
  }
