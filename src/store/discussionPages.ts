import { applyDiscussionPostChanges, type DiscussionPostChange } from '../discussions/discussionPostLayout'
import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { initialOlderEndState, noteOlderPage } from '../lib/discussionScroll'
import { emptyFetchProgress, reduceFetchProgress, type FetchProgressEvent } from '../lib/fetchProgress'
import { sessionPhaseChanged } from './session'
import type { RootState } from './store'

export type DiscussionRequest = { scope: string; id: string }

export const emptyDiscussionPage = {
  discussionId: '',
  changesDuringLoad: [] as DiscussionPostChange[],
  requestId: null as string | null,
  progress: emptyFetchProgress(),
  olderEnd: initialOlderEndState(),
  olderMiss: false,
  generation: 0,
  posts: [] as any[],
  header: [] as any[],
}

type Pages = Partial<Record<string, typeof emptyDiscussionPage>>
const initialState: Pages = {}

const discussionPages = createSlice({
  name: 'discussionPages',
  initialState,
  reducers: {
    discussionPageOpened(state, { payload }: PayloadAction<{ scope: string; discussionId: string }>) {
      state[payload.scope] = { ...emptyDiscussionPage, discussionId: payload.discussionId }
    },
    discussionPageClosed(state, { payload: scope }: PayloadAction<string>) {
      delete state[scope]
    },
    discussionLoadStarted(state, { payload }: PayloadAction<DiscussionRequest & { event?: FetchProgressEvent; reset?: boolean }>) {
      const page = state[payload.scope]
      if (!page) return
      page.requestId = payload.id
      page.changesDuringLoad = []
      page.progress = payload.event ? reduceFetchProgress(emptyFetchProgress(), payload.event) : emptyFetchProgress()
      if (payload.reset) {
        page.olderEnd = initialOlderEndState()
        page.olderMiss = false
        page.generation += 1
      }
    },
    discussionLoadProgressed(state, { payload }: PayloadAction<DiscussionRequest & { event: FetchProgressEvent }>) {
      const page = state[payload.scope]
      if (page?.requestId === payload.id) page.progress = reduceFetchProgress(page.progress, payload.event)
    },
    discussionLoadFinished(state, { payload }: PayloadAction<DiscussionRequest>) {
      const page = state[payload.scope]
      if (page?.requestId !== payload.id) return
      page.requestId = null
      page.changesDuringLoad = []
    },
    discussionContentPublished(state, { payload }: PayloadAction<{ scope: string; posts: any[]; header?: any[]; requestId?: string }>) {
      const page = state[payload.scope]
      if (!page || (payload.requestId && page.requestId !== payload.requestId)) return
      const changes = payload.requestId ? page.changesDuringLoad : []
      page.posts = applyDiscussionPostChanges(payload.posts, changes)
      if (payload.header) page.header = applyDiscussionPostChanges(payload.header, changes)
    },
    discussionPostChanged(state, { payload }: PayloadAction<DiscussionPostChange & { discussionId: string }>) {
      const { discussionId, ...change } = payload
      for (const page of Object.values(state)) {
        if (page?.discussionId !== discussionId) continue
        page.posts = applyDiscussionPostChanges(page.posts, [change])
        page.header = applyDiscussionPostChanges(page.header, [change])
        if (page.requestId) page.changesDuringLoad.push(change)
      }
    },
    discussionOlderPageRecorded(state, { payload }: PayloadAction<{ scope: string; generation: number; count: number }>) {
      const page = state[payload.scope]
      if (page?.generation !== payload.generation) return
      if (payload.count < 0) {
        page.olderMiss = true
      } else {
        const { attempts, reached } = noteOlderPage(page.olderEnd, payload.count)
        page.olderEnd = { attempts, reached }
      }
    },
    discussionOlderMissCleared(state, { payload: scope }: PayloadAction<string>) {
      const page = state[scope]
      if (page) page.olderMiss = false
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionPhaseChanged, (state, { payload }) => payload === 'signingOut' ? initialState : state)
  },
})

export const discussionPagesReducer = discussionPages.reducer
export const {
  discussionPageOpened, discussionPageClosed, discussionLoadStarted, discussionLoadProgressed,
  discussionLoadFinished, discussionContentPublished, discussionPostChanged, discussionOlderPageRecorded, discussionOlderMissCleared,
} = discussionPages.actions
export const selectDiscussionPage = (state: RootState, scope: string) => state.discussionPages[scope]
