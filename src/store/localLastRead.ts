import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { isLocalLastReadEnabled, localLastReadKey, type LocalLastReadEntry, type LocalLastReadStore } from '../lib/localLastRead'
import { sessionPhaseChanged } from './session'
import { selectSettings } from './settings'
import type { RootState } from './store'

const initialState = { entries: {} as LocalLastReadStore, hydrated: false }
const localLastRead = createSlice({
  name: 'localLastRead',
  initialState,
  reducers: {
    localLastReadLoaded: (_state, { payload }: PayloadAction<LocalLastReadStore>) =>
      ({ entries: payload, hydrated: true }),
    localLastReadChanged(state, { payload }: PayloadAction<{ discussionId: string; entry: LocalLastReadEntry | null }>) {
      if (payload.entry) state.entries[payload.discussionId] = payload.entry
      else delete state.entries[payload.discussionId]
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionPhaseChanged, (state, { payload }) => payload === 'signingOut' ? initialState : state)
  },
})

export const localLastReadReducer = localLastRead.reducer
export const { localLastReadLoaded, localLastReadChanged } = localLastRead.actions
export const selectLocalLastRead = (state: RootState) => state.localLastRead
export const selectLocalLastReadEntries = (state: RootState) => state.localLastRead.entries
export const selectLocalLastReadEnabled = (state: RootState) => isLocalLastReadEnabled(selectSettings(state))
export const selectHasLocalLastRead = createSelector(
  [selectLocalLastReadEnabled, selectLocalLastReadEntries],
  (enabled, entries) => enabled && Object.keys(entries).length > 0,
)

export function selectLocalLastReadPostId(state: RootState, discussionId: string | number) {
  const key = localLastReadKey(discussionId)
  return key && selectLocalLastReadEnabled(state) ? selectLocalLastReadEntries(state)[key]?.postId : undefined
}
