import { nanoid } from '@reduxjs/toolkit'
import { addCoverage, coverageForEpoch, isIsoCovered, mergeTimelineEvents } from '../lib/eventTimeline'
import { isoDate } from '../lib/events'
import type { Nyx } from '../lib/Nyx'
import {
  eventTimelineDayFinished, eventTimelineDayStarted, eventTimelineFinished, eventTimelineStarted, selectEventTimeline,
} from './eventTimeline'
import type { SessionRuntime } from './session'
import type { AppDispatch, RootState } from './store'

async function fetchEpoch(nyx: Nyx, epoch: 'future' | 'past') {
  const response = await nyx.api.getEvents({ epoch, order: 'proximity' })
  return response && !response.error && Array.isArray(response.events) ? response.events : undefined
}

export const loadEventTimeline = (nyx: Nyx, now = new Date()) =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    if (runtime.client !== nyx) return
    const date = isoDate(now)
    const timeline = selectEventTimeline(getState())
    if (timeline.date === date && timeline.loading) return
    const request = { date, id: nanoid() }
    dispatch(eventTimelineStarted(request))
    const [future, past] = await Promise.all([
      fetchEpoch(nyx, 'future').catch(() => undefined),
      fetchEpoch(nyx, 'past').catch(() => undefined),
    ])
    if (runtime.client !== nyx) return
    if (!future && !past) {
      dispatch(eventTimelineFinished(request))
      return
    }
    const futureCoverage = future ? [coverageForEpoch('future', future, now)] : []
    dispatch(eventTimelineFinished({
      ...request,
      events: mergeTimelineEvents([], [...(future ?? []), ...(past ?? [])]),
      coverage: past ? addCoverage(futureCoverage, coverageForEpoch('past', past, now)) : futureCoverage,
    }))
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
