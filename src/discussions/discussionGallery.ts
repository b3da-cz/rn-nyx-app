import { addListener, isAnyOf } from '@reduxjs/toolkit'
import { galleryDiscussionImageViewed, galleryDiscussionPostRated, galleryDiscussionReturnRequested } from '../store/gallery'
import type { AppDispatch } from '../store/store'
import type { DiscussionView } from '../view/DiscussionView'

type GalleryDiscussionView = Pick<DiscussionView, 'revealPostImage' | 'onPostRated' | 'flushImageReveals' | 'scrollToPostById'> & {
  props: Pick<DiscussionView['props'], 'scope' | 'readPage'>
}

const matchesGalleryAction = isAnyOf(galleryDiscussionImageViewed, galleryDiscussionPostRated, galleryDiscussionReturnRequested)

export function listenToDiscussionGallery(dispatch: AppDispatch, getView: () => GalleryDiscussionView | null) {
  return dispatch(addListener({
    matcher: matchesGalleryAction,
    effect: async action => {
      const view = getView()
      if (!view || view.props.scope !== action.payload.scope || !view.props.readPage()) return
      if (galleryDiscussionImageViewed.match(action)) {
        await view.revealPostImage(action.payload.image)
      } else if (galleryDiscussionPostRated.match(action)) {
        view.onPostRated(action.payload.post)
      } else {
        await view.flushImageReveals()
        if (getView() === view && view.props.readPage()) view.scrollToPostById(action.payload.postId)
      }
    },
  }))
}
