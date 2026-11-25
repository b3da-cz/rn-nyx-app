import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { EventListItem } from 'nyx-api'
import { addCoverage, dayCoverage, mergeTimelineEvents, type TimelineCoverage } from '../lib/eventTimeline'
import { sessionPhaseChanged } from './session'
import type { RootState } from './store'

type Request = { date: string; id: string }
type Timeline = {
  date?: string
  id?: string
  loading: boolean
  events: EventListItem[]
  coverage: TimelineCoverage[]
  pendingDays: Record<string, true>
}

const initialState: Timeline = { loading: false, events: [], coverage: [], pendingDays: {} }

const eventTimeline = createSlice({
  name: 'eventTimeline',
  initialState,
  reducers: {
    eventTimelineStarted: (state, { payload }: PayloadAction<Request>) => {
      state.date = payload.date
      state.id = payload.id
      state.loading = true
      state.pendingDays = {}
    },
    eventTimelineFinished: (state, { payload }: PayloadAction<Request & {
      events?: EventListItem[]
      coverage?: TimelineCoverage[]
    }>) => {
      if (state.id !== payload.id || state.date !== payload.date) return
      state.loading = false
      if (payload.events && payload.coverage) {
        state.events = payload.events
        state.coverage = payload.coverage
      }
    },
    eventTimelineDayStarted: (state, { payload }: PayloadAction<Request & { iso: string }>) => {
      if (state.id !== payload.id || state.date !== payload.date) return
      state.pendingDays[payload.iso] = true
    },
    eventTimelineDayFinished: (state, { payload }: PayloadAction<Request & { iso: string; events?: EventListItem[] }>) => {
      if (state.id !== payload.id || state.date !== payload.date) return
      delete state.pendingDays[payload.iso]
      if (!payload.events) return
      state.events = mergeTimelineEvents(state.events, payload.events)
      state.coverage = addCoverage(state.coverage, dayCoverage(payload.iso))
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionPhaseChanged, (state, { payload }) => payload === 'signingOut' ? initialState : state)
  },
})

export const {
  eventTimelineStarted, eventTimelineFinished, eventTimelineDayStarted, eventTimelineDayFinished,
} = eventTimeline.actions
export const eventTimelineReducer = eventTimeline.reducer
export const selectEventTimeline = (state: RootState) => state.eventTimeline
