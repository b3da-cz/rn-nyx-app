import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { sessionPhaseChanged } from './session'
import type { RootState } from './store'

export type DiscussionListKind = 'history' | 'bookmarks'

export type BookmarkGroup = {
  category: { id?: number; category_name: string }
  bookmarks: any[]
}

export type DiscussionListData = {
  rows: any[]
  groups: BookmarkGroup[]
}

function emptyList() {
  return {
    data: { rows: [], groups: [] } as DiscussionListData,
    requestId: '',
    includeSeen: false,
    fetchedIncludesSeen: false,
    isLoading: false,
    refreshing: false,
    fetchedAt: 0,
  }
}

const initialState = { history: emptyList(), bookmarks: emptyList(), lastViewedAt: 0 }
type Request = { kind: DiscussionListKind; id: string }

const lists = createSlice({
  name: 'discussionLists',
  initialState,
  reducers: {
    discussionVisited(state, { payload: at }: PayloadAction<number>) {
      state.lastViewedAt = at
    },
    listRequested(state, { payload }: PayloadAction<Request & { includeSeen: boolean; force: boolean }>) {
      const list = state[payload.kind]
      list.requestId = payload.id
      list.includeSeen = payload.includeSeen
      list.isLoading = true
      list.refreshing = payload.force || !(list.data.rows.length || list.data.groups.length)
    },
    listCacheLoaded(state, { payload }: PayloadAction<Request & { data: DiscussionListData }>) {
      const list = state[payload.kind]
      if (list.requestId === payload.id && list.isLoading && !list.fetchedAt) {
        list.data = payload.data
      }
    },
    listFinished(state, { payload }: PayloadAction<Request & { data?: DiscussionListData; fetchedAt?: number }>) {
      const list = state[payload.kind]
      if (list.requestId !== payload.id) return
      if (payload.data) list.data = payload.data
      if (payload.fetchedAt) {
        list.fetchedAt = payload.fetchedAt
        list.fetchedIncludesSeen = list.includeSeen
      }
      list.isLoading = false
      list.refreshing = false
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionPhaseChanged, (state, { payload }) => payload === 'signingOut' ? initialState : state)
  },
})

export const discussionListsReducer = lists.reducer
export const { discussionVisited, listRequested, listCacheLoaded, listFinished } = lists.actions
export const selectDiscussionList = (state: RootState, kind: DiscussionListKind) => state.discussionLists[kind]
export const selectDiscussionListsLastVisited = (state: RootState) => state.discussionLists.lastViewedAt
