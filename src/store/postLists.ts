import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { emptyFetchProgress, reduceFetchProgress, type FetchProgressEvent } from '../lib/fetchProgress'
import { exclusiveLastPostsFilter } from '../lib/lastPosts'
import type { SearchKind, SearchSection } from '../lib/search'
import { sessionPhaseChanged } from './session'
import type { RootState } from './store'

export type PostListKind = 'search' | 'lastPosts'
export type LastPostsFilter = ReturnType<typeof exclusiveLastPostsFilter>
type Request = { kind: PostListKind; id: string }

const empty = () => ({
  id: '',
  posts: [] as any[],
  sections: [] as SearchSection[],
  progress: emptyFetchProgress(),
  isFetching: false,
  fetchedAt: 0,
  postsEnd: false,
})

const initialState = {
  query: { phrase: '', kind: 'all' as SearchKind },
  filter: exclusiveLastPostsFilter(),
  search: empty(),
  lastPosts: empty(),
}

const lists = createSlice({
  name: 'postLists',
  initialState,
  reducers: {
    queryChanged(state, { payload }: PayloadAction<typeof initialState.query>) {
      if (state.query.phrase === payload.phrase && state.query.kind === payload.kind) return
      state.query = payload
      state.search = empty()
    },
    lastPostsFilterChanged(state, { payload }: PayloadAction<LastPostsFilter>) {
      state.filter = payload
      state.lastPosts = empty()
    },
    postListRequested(state, { payload }: PayloadAction<Request & { progress: FetchProgressEvent }>) {
      const result = state[payload.kind]
      result.id = payload.id
      result.isFetching = true
      result.progress = reduceFetchProgress(emptyFetchProgress(), payload.progress)
    },
    postListProgressed(state, { payload }: PayloadAction<Request & { progress: FetchProgressEvent }>) {
      const result = state[payload.kind]
      if (result.id === payload.id) result.progress = reduceFetchProgress(result.progress, payload.progress)
    },
    postListFinished(state, { payload }: PayloadAction<Request & {
      posts?: any[]
      sections?: SearchSection[]
      postsEnd?: boolean
      fetchedAt?: number
    }>) {
      const result = state[payload.kind]
      if (result.id !== payload.id) return
      if (payload.posts) result.posts = payload.posts
      if (payload.sections) result.sections = payload.sections
      if (payload.fetchedAt) result.fetchedAt = payload.fetchedAt
      if (payload.postsEnd !== undefined) result.postsEnd = payload.postsEnd
      result.isFetching = false
    },
    postListImagesRevealed(state, { payload }: PayloadAction<Request & { posts: any[] }>) {
      const result = state[payload.kind]
      if (result.id !== payload.id) return
      result.posts = payload.posts
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionPhaseChanged, (state, { payload }) => payload === 'signingOut' ? initialState : state)
  },
})

export const postListsReducer = lists.reducer
export const {
  queryChanged, lastPostsFilterChanged, postListRequested, postListProgressed, postListFinished, postListImagesRevealed,
} = lists.actions
export const selectSearchQuery = (state: RootState) => state.postLists.query
export const selectLastPostsFilter = (state: RootState) => state.postLists.filter
export const selectPostList = (state: RootState, kind: PostListKind) => state.postLists[kind]
