import { nanoid } from '@reduxjs/toolkit'
import { toEventDetail } from '../lib/eventDetail'
import { applyMyAttendance, type MyAttendance } from '../lib/events'
import type { Nyx } from '../lib/Nyx'
import { eventDetailSettled, eventDetailStarted, selectEventDetail } from './eventDetails'
import type { SessionRuntime } from './session'
import type { AppDispatch, RootState } from './store'

export const beginEventDetailRead = (key: string) =>
  (_dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    const order = (runtime.eventDetailReadOrder ?? 0) + 1
    runtime.eventDetailReadOrder = order
    return { key, order, revision: selectEventDetail(getState(), key)?.revision }
  }

async function fetchEventDetail(nyx: Nyx, key: string) {
  const response = await nyx.api.getDiscussion(key)
  return response && !response.error ? toEventDetail(response.discussion_common) ?? undefined : undefined
}

export const reloadEventAttendees = (key: string) =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    const nyx = runtime.client
    const entry = selectEventDetail(getState(), key)
    if (!nyx || !entry) return
    const pending = runtime.eventAttendance?.get(key)
    if (pending) {
      await pending
      if (entry.operation === 'attendance' || runtime.client !== nyx ||
        selectEventDetail(getState(), key)?.revision !== entry.revision) return
    }
    const id = nanoid()
    dispatch(eventDetailStarted({ key, id, operation: 'reload' }))
    const detail = await fetchEventDetail(nyx, key).catch(() => undefined)
    if (runtime.client === nyx) dispatch(eventDetailSettled({ key, id, revision: nanoid(), detail }))
  }

export const setEventAttendance = (key: string, next: MyAttendance) =>
  (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    const nyx = runtime.client
    const entry = selectEventDetail(getState(), key)
    const previous = entry?.detail
    if (!nyx || !previous || runtime.eventAttendance?.has(key) || previous.myAttendance === next) return
    const id = nanoid()
    const optimistic = applyMyAttendance(previous, '', next)
    dispatch(eventDetailStarted({ key, id, operation: 'attendance', detail: optimistic }))
    const pending = runtime.eventAttendance ??= new Map()
    const save = async () => {
      let detail = previous
      try {
        const response = await nyx.api.setEventAttendance(key, next)
        if (!response || response.error || runtime.client !== nyx) return
        detail = optimistic
        detail = (await fetchEventDetail(nyx, key)) ?? optimistic
      } catch {
        // Retain the confirmed change if only the follow-up attendee refresh failed.
      } finally {
        if (runtime.client === nyx) dispatch(eventDetailSettled({ key, id, revision: nanoid(), detail }))
      }
    }
    const operation = save().finally(() => {
      if (pending.get(key) === operation) pending.delete(key)
    })
    pending.set(key, operation)
    return operation
  }
