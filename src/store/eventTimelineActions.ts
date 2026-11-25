import { nanoid } from '@reduxjs/toolkit'
import { addCoverage, coverageForEpoch, isIsoCovered, mergeTimelineEvents } from '../lib/eventTimeline'
import { isoDate } from '../lib/events'
import type { Nyx } from '../lib/Nyx'
import {
  eventTimelineDayFinished, eventTimelineDayStarted, eventTimelineFinished, eventTimelineStarted, selectEventTimeline,
} from './eventTimeline'
import type { SessionRuntime } from './session'
import type { AppDispatch, RootState } from './store'

export const loadEventTimeline = (nyx: Nyx, now = new Date()) =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    if (runtime.client !== nyx) return
    const date = isoDate(now)
    const timeline = selectEventTimeline(getState())
    if (timeline.date === date && timeline.loading) return
    const request = { date, id: nanoid() }
    dispatch(eventTimelineStarted(request))
    try {
      const [future, past] = await Promise.all([
        nyx.api.getEvents({ epoch: 'future', order: 'proximity' }),
        nyx.api.getEvents({ epoch: 'past', order: 'proximity' }),
      ])
      if (runtime.client !== nyx) return
      if (!future || future.error || !Array.isArray(future.events) || !past || past.error || !Array.isArray(past.events)) {
        dispatch(eventTimelineFinished(request))
        return
      }
      dispatch(eventTimelineFinished({
        ...request,
        events: mergeTimelineEvents([], [...future.events, ...past.events]),
        coverage: addCoverage([coverageForEpoch('future', future.events, now)], coverageForEpoch('past', past.events, now)),
      }))
    } catch {
      if (runtime.client === nyx) dispatch(eventTimelineFinished(request))
    }
  }

export const loadEventTimelineDay = (nyx: Nyx, iso: string) =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    if (runtime.client !== nyx) return
    const { date, id, loading, coverage, pendingDays } = selectEventTimeline(getState())
    if (!id || !date || loading || !iso || pendingDays[iso] || isIsoCovered(coverage, iso)) return
    const request = { date, id, iso }
    dispatch(eventTimelineDayStarted(request))
    try {
      const response = await nyx.api.getEvents({ epoch: iso, order: 'proximity' })
      const events = response && !response.error && Array.isArray(response.events) ? response.events : undefined
      if (runtime.client === nyx) dispatch(eventTimelineDayFinished({ ...request, events }))
    } catch {
      if (runtime.client === nyx) dispatch(eventTimelineDayFinished(request))
    }
  }
