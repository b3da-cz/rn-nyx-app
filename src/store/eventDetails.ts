import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { EventDetailData } from '../lib/events'
import { sessionPhaseChanged } from './session'
import type { RootState } from './store'

type EventDetail = {
  viewers: string[]
  detail?: EventDetailData
  revision: string
  networkReadOrder?: number
  operation?: 'reload' | 'attendance'
}

const initialState: Partial<Record<string, EventDetail>> = {}

const eventDetails = createSlice({
  name: 'eventDetails',
  initialState,
  reducers: {
    eventDetailOpened: (state, { payload }: PayloadAction<{ key: string; scope: string; revision: string }>) => {
      const { key, scope, revision } = payload
      const entry = state[key]
      if (!entry) state[key] = { viewers: [scope], revision }
      else if (!entry.viewers.includes(scope)) entry.viewers.push(scope)
    },
    eventDetailClosed: (state, { payload }: PayloadAction<{ key: string; scope: string }>) => {
      const entry = state[payload.key]
      if (!entry) return
      entry.viewers = entry.viewers.filter(scope => scope !== payload.scope)
      if (!entry.viewers.length) delete state[payload.key]
    },
    eventDetailReceived: (state, { payload }: PayloadAction<{
      key: string
      detail: EventDetailData
      revision?: string
      order: number
      fromCache: boolean
    }>) => {
      const { key, revision, detail, order, fromCache } = payload
      const entry = state[key]
      if (!entry || entry.operation || entry.revision !== revision || (fromCache && entry.detail)) return
      if (entry.networkReadOrder !== undefined && order <= entry.networkReadOrder) return
      entry.detail = detail
      entry.networkReadOrder = fromCache ? undefined : order
    },
    eventDetailStarted: (state, { payload }: PayloadAction<{
      key: string
      id: string
      operation: NonNullable<EventDetail['operation']>
      detail?: EventDetailData
    }>) => {
      const { key, id, operation, detail } = payload
      const entry = state[key]
      if (!entry) return
      entry.detail = detail ?? entry.detail
      entry.revision = id
      entry.operation = operation
      delete entry.networkReadOrder
    },
    eventDetailSettled: (state, { payload }: PayloadAction<{
      key: string
      id: string
      revision: string
      detail?: EventDetailData
    }>) => {
      const entry = state[payload.key]
      if (entry?.revision !== payload.id) return
      entry.detail = payload.detail ?? entry.detail
      entry.revision = payload.revision
      delete entry.operation
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionPhaseChanged, (state, { payload }) => payload === 'signingOut' ? initialState : state)
  },
})

export const {
  eventDetailOpened, eventDetailClosed, eventDetailReceived, eventDetailStarted, eventDetailSettled,
} = eventDetails.actions
export const eventDetailsReducer = eventDetails.reducer
export const selectEventDetail = (state: RootState, key: string) => state.eventDetails[key]
