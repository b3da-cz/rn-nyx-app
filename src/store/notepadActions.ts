import { nanoid } from '@reduxjs/toolkit'
import type { Nyx } from '../lib/Nyx'
import {
  notepadEntriesFromHtml, notepadEntriesFromWebMessage, notepadSections, notepadSelected, type NotepadDetail,
} from '../lib/notepad'
import {
  notepadEntryFinished, notepadEntryKey, notepadEntryStarted, notepadListFinished, notepadListStarted,
  notepadWebFallbackStarted, selectNotepadList,
} from './notepad'
import type { SessionRuntime } from './session'
import type { AppDispatch, RootState } from './store'

const fromHtml = (html: string) => notepadSections({ entries: notepadEntriesFromHtml(html) })
const hasEntries = (sections: ReturnType<typeof notepadSections>) => sections.some(section => section.entries.length > 0)
const errorMessage = (error: unknown) => error instanceof Error ? error.message : undefined

export const loadNotepadList = (nyx: Nyx) =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    if (runtime.client !== nyx) return
    const id = nanoid()
    const current = () => runtime.client === nyx && selectNotepadList(getState()).load?.id === id
    dispatch(notepadListStarted(id))

    let error: string | undefined
    try {
      const response = await nyx.api.getNotepadPayload()
      if (!current()) return
      const sections = notepadSections(response)
      if (hasEntries(sections)) {
        dispatch(notepadListFinished({ id, sections, source: 'api' }))
        return
      }
      error = response?.error ? String(response.error) : undefined
      if (typeof response?._html === 'string') {
        const parsed = fromHtml(response._html)
        if (hasEntries(parsed)) {
          dispatch(notepadListFinished({ id, sections: parsed, source: 'html' }))
          return
        }
      }
    } catch (failure) {
      error = errorMessage(failure)
    }
    if (!current()) return

    try {
      const html = await nyx.api.getNotepadPage()
      if (!current()) return
      const sections = fromHtml(html)
      if (hasEntries(sections)) {
        dispatch(notepadListFinished({ id, sections, source: 'html' }))
        return
      }
    } catch (failure) {
      error ??= errorMessage(failure)
    }
    if (current()) dispatch(notepadWebFallbackStarted({ id, error }))
  }

export const finishNotepadWebFallback = (nyx: Nyx, id: string, raw?: string) =>
  (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    const list = selectNotepadList(getState())
    if (runtime.client !== nyx || list.load?.id !== id || list.load.phase !== 'web') return
    const entries = notepadEntriesFromWebMessage(raw)
    if (entries.length) {
      dispatch(notepadListFinished({ id, sections: notepadSections({ entries }), source: 'cookies' }))
      return
    }
    try {
      if (raw !== undefined && !JSON.parse(raw)?.done) return
    } catch {
      return
    }
    dispatch(notepadListFinished({ id, sections: [], source: 'cookies', error: list.error }))
  }

export const loadNotepadEntry = (nyx: Nyx, entryId: number | string) =>
  async (dispatch: AppDispatch, _getState: () => RootState, runtime: SessionRuntime) => {
    const key = notepadEntryKey(entryId)
    if (runtime.client !== nyx || key === undefined) return
    const id = nanoid()
    dispatch(notepadEntryStarted({ key, id }))
    let entry: NotepadDetail | null | undefined
    try {
      const response = await nyx.api.getNotepadEntry(entryId)
      const selected = response?.error ? null : notepadSelected(response)
      if (!selected) {
        entry = null
      } else if (notepadEntryKey(selected.id) === key) {
        const { category_id, title, public: visibility, inserted_at, updated_at, content, content_raw } = selected
        entry = { id: Number(key), category_id, title, public: visibility, inserted_at, updated_at, content, content_raw }
      }
    } catch {
      // Keep the existing entry if the refresh fails.
    } finally {
      if (runtime.client === nyx) dispatch(notepadEntryFinished({ key, id, entry }))
    }
  }
