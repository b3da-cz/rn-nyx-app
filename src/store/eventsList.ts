import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { EventArea, EventCalendarDay, EventCategory, EventListItem } from 'nyx-api'
import { eventsCacheKey } from '../lib/feedCache'
import { defaultEventFilters, type EventListFilters } from '../lib/events'
import { sessionPhaseChanged } from './session'
import type { RootState } from './store'

export type EventsData = {
  events: EventListItem[]
  calendar: Record<string, EventCalendarDay>
  categories: EventCategory[]
  areas: EventArea[]
}

type EventsQuery = { requestId: string; fetching: boolean; data?: EventsData }
type Request = { key: string; requestId: string }
type EventsList = {
  filters: EventListFilters | null
  activeKey?: string
  queries: Record<string, EventsQuery>
  recentKeys: string[]
  calendar: EventsData['calendar']
  categories: EventCategory[]
  areas: EventArea[]
}

const initialState: EventsList = { filters: null, queries: {}, recentKeys: [], calendar: {}, categories: [], areas: [] }

const eventsList = createSlice({
  name: 'eventsList',
  initialState,
  reducers: {
    eventFiltersSelected: (state, { payload }: PayloadAction<EventListFilters>) => {
      state.filters = payload
    },
    eventsQueryStarted: (state, { payload: { key, requestId, silent } }: PayloadAction<Request & { silent: boolean }>) => {
      state.activeKey = key
      state.recentKeys = [key, ...state.recentKeys.filter(item => item !== key)]
      const evicted = state.recentKeys.splice(8)
      evicted.forEach(item => { delete state.queries[item] })
      const data = state.queries[key]?.data
      state.queries[key] = { requestId, fetching: !silent || !data, data }
    },
    eventsQueryPublished: (state, { payload: { key, requestId, data, fetching } }: PayloadAction<Request & {
      data?: EventsData
      fetching: boolean
    }>) => {
      const query = state.queries[key]
      if (query?.requestId !== requestId) return
      query.fetching = fetching
      if (!data) return
      query.data = data
      if (key !== state.activeKey) return
      state.calendar = data.calendar
      if (data.categories.length) state.categories = data.categories
      if (data.areas.length) state.areas = data.areas
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionPhaseChanged, (state, { payload }) => payload === 'signingOut' ? initialState : state)
  },
})

export const { eventFiltersSelected, eventsQueryStarted, eventsQueryPublished } = eventsList.actions
export const eventsListReducer = eventsList.reducer
// Selectors must give the same reference before the first focus initializes the filters.
const initialFilters = defaultEventFilters()
export const selectEventFilters = (state: RootState) => state.eventsList.filters ?? initialFilters
export const selectEventsQuery = (state: RootState, key: string) => state.eventsList.queries[key]
export const selectActiveEventsQuery = (state: RootState) =>
  state.eventsList.queries[state.eventsList.activeKey ?? eventsCacheKey(selectEventFilters(state))]
export const selectEventCategories = (state: RootState) => state.eventsList.categories
export const selectEventAreas = (state: RootState) => state.eventsList.areas
export const selectEventCalendar = (state: RootState) =>
  selectActiveEventsQuery(state)?.data?.calendar ?? state.eventsList.calendar
