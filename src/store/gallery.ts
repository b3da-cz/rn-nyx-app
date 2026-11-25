import { createAction, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { FeedKey } from './feeds'
import type { PostListKind } from './postLists'
import { sessionPhaseChanged } from './session'
import type { RootState } from './store'

export type GalleryImage = {
  url: string
  src: string
  id?: string | number
  byteLength?: number
  postId?: number | string
  discussionId?: number | string
  myRating?: string | null
  canBeRated?: boolean
}

export type GallerySource =
  | { type: 'discussion'; scope: string }
  | { type: 'feeds'; keys: FeedKey[]; fontSize?: number }
  | { type: 'customList'; listId: string; fontSize?: number }
  | { type: 'postList'; kind: PostListKind; id: string; fontSize?: number }

export type GalleryEntry = {
  images: GalleryImage[]
  imgIndex: number
  source?: GallerySource
  ratings: Record<string, string>
}

export type GalleryRating = {
  id?: string | number
  my_rating?: string | null
  rating?: number
  location?: string
}

const initialState: Partial<Record<string, GalleryEntry>> = {}
const gallery = createSlice({
  name: 'gallery',
  initialState,
  reducers: {
    galleryOpened(state, { payload }: PayloadAction<{ id: string; entry: Omit<GalleryEntry, 'ratings'> }>) {
      state[payload.id] = { ...payload.entry, ratings: {} }
    },
    galleryRemoved(state, { payload: id }: PayloadAction<string>) {
      delete state[id]
    },
    galleryRatingChanged(state, { payload }: PayloadAction<{ id: string; postId: string; rating: string }>) {
      const entry = state[payload.id]
      if (entry) entry.ratings[payload.postId] = payload.rating
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionPhaseChanged, (state, { payload }) => payload === 'signingOut' ? initialState : state)
  },
})

export const galleryDiscussionImageViewed = createAction<{ scope: string; image: Pick<GalleryImage, 'src' | 'url' | 'id'> }>(
  'gallery/discussionImageViewed',
)
export const galleryDiscussionPostRated = createAction<{ scope: string; post: GalleryRating }>('gallery/discussionPostRated')
export const galleryDiscussionReturnRequested = createAction<{ scope: string; postId: string | number }>('gallery/discussionReturnRequested')

export const { galleryOpened, galleryRemoved, galleryRatingChanged } = gallery.actions
export const galleryReducer = gallery.reducer
export const selectGallery = (state: RootState, id: string) => state.gallery[id]
