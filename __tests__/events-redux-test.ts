import type { EventListItem } from 'nyx-api'
import { invalidateFeedCache, updateFeedCache } from '../src/lib/discussionCacheIo'
import { defaultEventFilters, type EventDetailData } from '../src/lib/events'
import { eventsCacheKey, rememberEventsQuery } from '../src/lib/feedCache'
import type { Nyx } from '../src/lib/Nyx'
import { Storage } from '../src/lib/Storage'
import { beginEventDetailRead, reloadEventAttendees, setEventAttendance } from '../src/store/eventDetailActions'
import { eventDetailClosed, eventDetailOpened, eventDetailReceived, selectEventDetail } from '../src/store/eventDetails'
import { loadEventTimeline, loadEventTimelineDay } from '../src/store/eventTimelineActions'
import { selectEventTimeline } from '../src/store/eventTimeline'
import { selectActiveEventsQuery, selectEventFilters } from '../src/store/eventsList'
import { changeEventFilters, loadEventsList } from '../src/store/eventsListActions'
import { sessionPhaseChanged, type SessionRuntime } from '../src/store/session'
import { createAppStore } from '../src/store/store'

jest.mock('@react-navigation/native', () => ({}))
jest.mock('../src/lib/Parser', () => ({}))

const event = (id: number): EventListItem => ({
  discussion_id: id,
  my_attendance: 'going',
  duration: { start: '2026-11-26T20:00:00', end: '2026-11-26T21:00:00' },
} as EventListItem)

function openEvents() {
  const api = { getEvents: jest.fn(), getDiscussion: jest.fn(), setEventAttendance: jest.fn() }
  const client = { api, holdErrors: jest.fn(), releaseErrors: jest.fn() } as unknown as Nyx
  const runtime: SessionRuntime = { client }
  return { ...api, client, runtime, store: createAppStore(runtime) }
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {}
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}

beforeEach(async () => {
  await Storage.removeAll()
  await invalidateFeedCache()
})

it('keeps the active date query when another date finishes late and refreshes it on return', async () => {
  const { store, client, getEvents } = openEvents()
  const first = deferred<{ events: EventListItem[] }>()
  const started = deferred<void>()
  getEvents.mockImplementationOnce(() => { started.resolve(); return first.promise })
    .mockResolvedValueOnce({ events: [event(2)] })
    .mockResolvedValueOnce({ events: [event(2), event(3)] })
  const initial = store.dispatch(loadEventsList(client))
  await started.promise
  const filters = { ...selectEventFilters(store.getState()), epoch: '2026-11-26' }
  const selected = new Promise<void>(resolve => {
    const unsubscribe = store.subscribe(() => {
      if (selectActiveEventsQuery(store.getState())?.data?.events[0]?.discussion_id !== 2) return
      unsubscribe()
      resolve()
    })
  })
  store.dispatch(changeEventFilters(client, filters))
  await selected
  first.resolve({ events: [event(1)] })
  await initial
  const ids = () => selectActiveEventsQuery(store.getState())?.data?.events.map(item => item.discussion_id)
  expect(ids()).toEqual([2])
  expect(getEvents).toHaveBeenLastCalledWith(expect.objectContaining({ epoch: filters.epoch }))

  await store.dispatch(loadEventsList(client, true))
  expect(ids()).toEqual([2, 3])
})

it('restores cached events offline and keeps the list while browsing calendar months', async () => {
  const { store, client, getEvents } = openEvents()
  await updateFeedCache(cache => rememberEventsQuery(cache, eventsCacheKey(defaultEventFilters()), {
    events: [event(3)], calendar: {}, categories: [], areas: [],
  }))
  getEvents.mockResolvedValue({ error: 'offline' })
  await store.dispatch(loadEventsList(client))
  const before = selectActiveEventsQuery(store.getState())
  const filters = selectEventFilters(store.getState())
  store.dispatch(changeEventFilters(client, { ...filters, month: filters.month === 12 ? 1 : filters.month + 1 }))

  expect(getEvents).toHaveBeenCalledTimes(1)
  expect(before).toMatchObject({ fetching: false, data: { events: [event(3)] } })
  expect(selectActiveEventsQuery(store.getState())).toBe(before)
  expect(client.releaseErrors).toHaveBeenCalledWith(true)
})

it('deduplicates timeline day requests and ignores a day response after a timeline reload', async () => {
  const { store, client, getEvents } = openEvents()
  const cap = Array.from({ length: 50 }, (_, index) => event(index + 1))
  const day = deferred<{ events: EventListItem[] }>()
  const now = new Date(2026, 10, 25)
  getEvents.mockResolvedValueOnce({ events: cap }).mockResolvedValueOnce({ events: [] })
    .mockReturnValueOnce(day.promise)
    .mockResolvedValueOnce({ events: [event(52)] }).mockResolvedValueOnce({ events: [] })
  await store.dispatch(loadEventTimeline(client, now))
  const pending = store.dispatch(loadEventTimelineDay(client, '2026-12-02'))
  await store.dispatch(loadEventTimelineDay(client, '2026-12-02'))
  expect(getEvents).toHaveBeenCalledTimes(3)

  await store.dispatch(loadEventTimeline(client, now))
  day.resolve({ events: [event(51)] })
  await pending
  expect(selectEventTimeline(store.getState()).events).toEqual([event(52)])
})

it.each([false, true])('keeps successful timeline data when one epoch fails (rejection: %s)', async rejects => {
  const { store, client, getEvents } = openEvents()
  getEvents.mockResolvedValueOnce({ events: [event(1)] })
  if (rejects) getEvents.mockRejectedValueOnce(new Error('offline'))
  else getEvents.mockResolvedValueOnce({ error: 'offline' })
  getEvents.mockResolvedValueOnce({ events: [event(2)] })

  await store.dispatch(loadEventTimeline(client, new Date(2026, 10, 25)))
  expect(selectEventTimeline(store.getState()).events).toEqual([event(1)])
  await store.dispatch(loadEventTimelineDay(client, '2026-11-24'))
  expect(getEvents).toHaveBeenLastCalledWith({ epoch: '2026-11-24', order: 'proximity' })
  expect(selectEventTimeline(store.getState()).events).toEqual([event(1), event(2)])
})

it('keeps attendance optimistic, rolls back errors and rejects stale page details', async () => {
  const { store, getDiscussion, setEventAttendance: save } = openEvents()
  const detail: EventDetailData = { name: 'First', parsed: null, images: [], going: 0, interested: 0, myAttendance: 'none', attendees: [] }
  const publish = (key: string, data: EventDetailData) =>
    store.dispatch(eventDetailReceived({ ...store.dispatch(beginEventDetailRead(key)), detail: data, fromCache: false }))
  store.dispatch(eventDetailOpened({ key: '1', scope: 'first', revision: 'opened-1' }))
  store.dispatch(eventDetailOpened({ key: '2', scope: 'second', revision: 'opened-2' }))
  publish('1', detail)
  publish('2', { ...detail, name: 'Second' })
  const olderRead = store.dispatch(beginEventDetailRead('1'))
  const rejected = deferred<{ error: string }>()
  save.mockReturnValueOnce(rejected.promise).mockResolvedValueOnce({})
  getDiscussion.mockResolvedValue({ discussion_common: {
    discussion: { name_static: 'Updated' },
    event_specific_data: { event: { going_people: 1 }, my_attendance: 'going' },
  } })

  const failed = store.dispatch(setEventAttendance('1', 'going'))
  expect(selectEventDetail(store.getState(), '1')?.detail?.myAttendance).toBe('going')
  rejected.resolve({ error: 'offline' })
  await failed
  expect(selectEventDetail(store.getState(), '1')?.detail?.myAttendance).toBe('none')

  const pending = store.dispatch(setEventAttendance('1', 'going'))
  await store.dispatch(reloadEventAttendees('1'))
  await pending
  store.dispatch(eventDetailReceived({ ...olderRead, detail, fromCache: false }))
  expect(selectEventDetail(store.getState(), '1')?.detail).toMatchObject({ name: 'Updated', myAttendance: 'going' })
  expect(selectEventDetail(store.getState(), '2')?.detail?.name).toBe('Second')
  expect(getDiscussion).toHaveBeenCalledTimes(1)

  store.dispatch(sessionPhaseChanged('signingOut'))
  expect(selectEventDetail(store.getState(), '1')).toBeUndefined()
})

it.each([false, true])('orders live event detail above older responses and cache (fromCache: %s)', fromCache => {
  const { store } = openEvents()
  const key = '1'
  store.dispatch(eventDetailOpened({ key, scope: 'first', revision: 'opened' }))
  const older = store.dispatch(beginEventDetailRead(key))
  const newer = store.dispatch(beginEventDetailRead(key))
  const detail: EventDetailData = { name: 'Event', parsed: null, images: [], going: 0, interested: 0, myAttendance: 'none', attendees: [] }

  store.dispatch(eventDetailReceived({ ...newer, detail, fromCache }))
  store.dispatch(eventDetailReceived({
    ...older, detail: { ...detail, going: 1, myAttendance: 'going' }, fromCache: false,
  }))

  expect(selectEventDetail(store.getState(), key)?.detail?.myAttendance).toBe(fromCache ? 'going' : 'none')
})

it('evicts the detail after its last viewer closes and ignores responses from the previous visit', () => {
  const { store } = openEvents()
  const key = '1'
  const detail: EventDetailData = { name: 'Event', parsed: null, images: [], going: 0, interested: 0, myAttendance: 'none', attendees: [] }
  store.dispatch(eventDetailOpened({ key, scope: 'first', revision: 'opened' }))
  store.dispatch(eventDetailOpened({ key, scope: 'second', revision: 'same-visit' }))
  const read = store.dispatch(beginEventDetailRead(key))
  store.dispatch(eventDetailReceived({ ...read, detail, fromCache: false }))

  store.dispatch(eventDetailClosed({ key, scope: 'first' }))
  expect(selectEventDetail(store.getState(), key)?.detail).toEqual(detail)
  store.dispatch(eventDetailClosed({ key, scope: 'second' }))
  store.dispatch(eventDetailReceived({ ...read, detail, fromCache: false }))
  expect(selectEventDetail(store.getState(), key)).toBeUndefined()

  store.dispatch(eventDetailOpened({ key, scope: 'first', revision: 'reopened' }))
  store.dispatch(eventDetailReceived({ ...read, detail, fromCache: false }))
  expect(selectEventDetail(store.getState(), key)?.detail).toBeUndefined()
})
