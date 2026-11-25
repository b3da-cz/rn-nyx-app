import { nanoid } from '@reduxjs/toolkit'
import { saveFeed } from '../feeds/feedRequests'
import { readFeedCache } from '../lib/discussionCacheIo'
import { eventsCacheKey, reconcileEvents, rememberEventsQuery } from '../lib/feedCache'
import { defaultEventFilters, toEventsQuery, type EventListFilters } from '../lib/events'
import type { Nyx } from '../lib/Nyx'
import {
  eventFiltersSelected, eventsQueryPublished, eventsQueryStarted, selectEventsQuery, type EventsData,
} from './eventsList'
import type { SessionRuntime } from './session'
import { selectSettings } from './settings'
import type { AppDispatch, RootState } from './store'

export const loadEventsList = (nyx: Nyx, silent = false) =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    if (runtime.client !== nyx) return
    let filters = getState().eventsList.filters
    if (!filters) {
      filters = defaultEventFilters()
      dispatch(eventFiltersSelected(filters))
    }
    const key = eventsCacheKey(filters)
    const request = { key, requestId: nanoid() }
    const current = () => runtime.client === nyx && selectEventsQuery(getState(), key)?.requestId === request.requestId
    const publish = (fetching: boolean, data?: EventsData) => {
      if (current()) dispatch(eventsQueryPublished({ ...request, fetching, data }))
    }
    dispatch(eventsQueryStarted({ ...request, silent }))
    let base = selectEventsQuery(getState(), key)?.data
    if (!base && selectSettings(getState()).isDiscussionCacheEnabled) {
      try {
        const cached = (await readFeedCache()).events?.queries?.[key]
        if (!current()) return
        if (cached && selectSettings(getState()).isDiscussionCacheEnabled) {
          base = cached
          publish(true, cached)
        }
      } catch (error) {
        console.warn(error)
      }
    }
    if (!current()) return

    nyx.holdErrors()
    let fallback = !!base
    try {
      const response = await nyx.api.getEvents(toEventsQuery(filters))
      if (!current() || !response || response.error || !Array.isArray(response.events)) return
      fallback = false
      const data = {
        events: reconcileEvents(base?.events, response.events).items,
        calendar: response.calendar || {},
        categories: response.categories?.length ? response.categories : base?.categories || [],
        areas: response.areas?.length ? response.areas : base?.areas || [],
      }
      publish(false, data)
      saveFeed(getState, current, store => rememberEventsQuery(store, key, data))
    } catch (error) {
      console.warn(error)
    } finally {
      publish(false)
      nyx.releaseErrors(current() && fallback)
    }
  }

export const changeEventFilters = (nyx: Nyx, filters: EventListFilters) =>
  (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    if (runtime.client !== nyx) return false
    const previous = getState().eventsList.filters ?? defaultEventFilters()
    dispatch(eventFiltersSelected(filters))
    // Paging the calendar changes its display month. Picking a date changes the list's epoch.
    const previousDisplayKey = eventsCacheKey({ ...previous, month: filters.month, year: filters.year })
    if (eventsCacheKey(filters) === previousDisplayKey) return previous.attendance !== filters.attendance
    void dispatch(loadEventsList(nyx))
    return true
  }
