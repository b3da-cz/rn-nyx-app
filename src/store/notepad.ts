import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { isAppDeveloper } from '../lib/developers'
import type { NotepadDetail, NotepadSection } from '../lib/notepad'
import { sessionPhaseChanged } from './session'
import type { RootState } from './store'

type NotepadSource = 'api' | 'html' | 'cookies'
type ListLoad = { id: string; phase: 'network' | 'web' }
type NotepadList = {
  sections: NotepadSection[]
  load?: ListLoad
  error?: string
  source?: NotepadSource
}
type EntryLoad = { key: string; id: string }
type EntryState = { requestId?: string; entry?: NotepadDetail | null }
type Notepad = {
  list: NotepadList
  entries: Record<string, EntryState>
  recentEntryKeys: string[]
}

const initialState: Notepad = { list: { sections: [] }, entries: {}, recentEntryKeys: [] }

const notepad = createSlice({
  name: 'notepad',
  initialState,
  reducers: {
    notepadListStarted: (state, { payload: id }: PayloadAction<string>) => {
      state.list = { sections: state.list.sections, load: { id, phase: 'network' } }
    },
    notepadWebFallbackStarted: (state, { payload }: PayloadAction<{ id: string; error?: string }>) => {
      if (state.list.load?.id !== payload.id || state.list.load.phase !== 'network') return
      state.list.load.phase = 'web'
      state.list.error = payload.error
    },
    notepadListFinished: (state, { payload }: PayloadAction<{
      id: string
      sections: NotepadSection[]
      source: NotepadSource
      error?: string
    }>) => {
      if (state.list.load?.id !== payload.id) return
      const { sections, source, error } = payload
      state.list = { sections, source, error }
    },
    notepadEntryStarted: (state, { payload: { key, id } }: PayloadAction<EntryLoad>) => {
      state.recentEntryKeys = [key, ...state.recentEntryKeys.filter(item => item !== key)]
      state.recentEntryKeys.splice(8).forEach(item => { delete state.entries[item] })
      state.entries[key] = { requestId: id, entry: state.entries[key]?.entry }
    },
    notepadEntryFinished: (state, { payload: { key, id, entry } }: PayloadAction<EntryLoad & {
      entry?: NotepadDetail | null
    }>) => {
      const current = state.entries[key]
      if (current?.requestId !== id) return
      state.entries[key] = { entry: entry === undefined ? current.entry : entry }
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionPhaseChanged, (state, { payload }) => payload === 'signingOut' ? initialState : state)
  },
})

export const {
  notepadListStarted, notepadWebFallbackStarted, notepadListFinished, notepadEntryStarted, notepadEntryFinished,
} = notepad.actions
export const notepadReducer = notepad.reducer
export const selectNotepadList = (state: RootState) => state.notepad.list
export const selectNotepadSource = (state: RootState, username?: string | null) =>
  isAppDeveloper(username) ? state.notepad.list.source : undefined
export function notepadEntryKey(id: unknown) {
  const value = typeof id === 'number' || (typeof id === 'string' && id.trim()) ? Number(id) : NaN
  return Number.isSafeInteger(value) ? String(value) : undefined
}
export const selectNotepadEntry = (state: RootState, id: unknown) => {
  const key = notepadEntryKey(id)
  return key === undefined ? undefined : state.notepad.entries[key]
}
