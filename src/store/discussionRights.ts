import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { DiscussionRightsPage, DiscussionRightsRow } from '../lib/discussionRights'
import { sessionPhaseChanged } from './session'
import type { RootState } from './store'

export const discussionRightsRowKey = (row: DiscussionRightsRow) => JSON.stringify([row.kind, row.username])
export const emptyDiscussionRights = {
  page: { rows: [], log: [], canEdit: false } as DiscussionRightsPage,
  viewers: 0,
  operation: null as { id: string; kind: string } | null,
  loadError: false,
}

type Request = { key: string; id: string }
type Pages = Partial<Record<string, typeof emptyDiscussionRights>>
const initialState: Pages = {}

const discussionRights = createSlice({
  name: 'discussionRights',
  initialState,
  reducers: {
    discussionRightsOpened(state, { payload }: PayloadAction<string>) {
      const previous = state[payload] || emptyDiscussionRights
      state[payload] = { ...previous, viewers: previous.viewers + 1 }
    },
    discussionRightsClosed(state, { payload }: PayloadAction<string>) {
      const previous = state[payload]
      if (!previous) return
      if (previous.viewers === 1) delete state[payload]
      else previous.viewers -= 1
    },
    discussionRightsStarted(state, { payload }: PayloadAction<Request & { kind: string; row?: DiscussionRightsRow }>) {
      const entry = state[payload.key]
      if (!entry) return
      entry.operation = { id: payload.id, kind: payload.kind }
      if (payload.row) replaceRow(entry.page, payload.row)
    },
    discussionRightsFinished(state, { payload }: PayloadAction<Request & {
      page?: DiscussionRightsPage; row?: DiscussionRightsRow; removed?: string; loadError?: boolean
    }>) {
      const entry = state[payload.key]
      if (entry?.operation?.id !== payload.id) return
      if (payload.page) entry.page = payload.page
      else if (payload.row) replaceRow(entry.page, payload.row)
      else if (payload.removed) entry.page.rows = entry.page.rows.filter(row => discussionRightsRowKey(row) !== payload.removed)
      if (payload.loadError !== undefined) entry.loadError = payload.loadError
      entry.operation = null
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionPhaseChanged, (state, { payload }) => payload === 'signingOut' ? initialState : state)
  },
})

function replaceRow(page: DiscussionRightsPage, replacement: DiscussionRightsRow) {
  const key = discussionRightsRowKey(replacement)
  const index = page.rows.findIndex(row => discussionRightsRowKey(row) === key)
  if (index >= 0) page.rows[index] = replacement
}

export const discussionRightsReducer = discussionRights.reducer
export const {
  discussionRightsOpened, discussionRightsClosed, discussionRightsStarted, discussionRightsFinished,
} = discussionRights.actions
export const selectDiscussionRights = (state: RootState, key: string) => state.discussionRights[key] || emptyDiscussionRights
