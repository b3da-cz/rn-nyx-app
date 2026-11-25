import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { emptyMessageDrafts, readDraft, type DraftBucket, type MessageDraftStore } from '../lib/messageDrafts'
import { sessionPhaseChanged } from './session'
import type { RootState } from './store'

const initialState = { drafts: emptyMessageDrafts(), hydrated: false, revision: 0, savedRevision: 0 }
const messageDrafts = createSlice({
  name: 'messageDrafts',
  initialState,
  reducers: {
    messageDraftChanged(state, { payload }: PayloadAction<{ bucket: DraftBucket; key: string; text: string }>) {
      const { bucket, key, text } = payload
      if (!key) return
      const value = text.trim() ? text : ''
      const entries = state.drafts[bucket]
      if (entries[key] === value || (state.hydrated && !value && entries[key] === undefined)) return
      if (value || !state.hydrated) entries[key] = value
      else delete entries[key]
      state.revision += 1
    },
    messageDraftsLoaded(state, { payload }: PayloadAction<MessageDraftStore>) {
      for (const bucket of ['club', 'mail'] as const) {
        const merged = { ...payload[bucket] }
        for (const [key, text] of Object.entries(state.drafts[bucket])) {
          if (text) merged[key] = text
          else delete merged[key]
        }
        state.drafts[bucket] = merged
      }
      state.hydrated = true
    },
    messageDraftsSaved(state, { payload: revision }: PayloadAction<number>) {
      state.savedRevision = revision
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionPhaseChanged, (state, { payload }) => payload === 'signingOut' ? initialState : state)
  },
})

export const messageDraftsReducer = messageDrafts.reducer
export const { messageDraftChanged, messageDraftsLoaded, messageDraftsSaved } = messageDrafts.actions
export const selectMessageDraft = (state: RootState, bucket: DraftBucket, key: string) =>
  readDraft(state.messageDrafts.drafts[bucket], key)
