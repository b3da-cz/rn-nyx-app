import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { EventDetailData } from '../lib/events'
import { sessionPhaseChanged } from './session'
import type { RootState } from './store'

type EventDetail = {
  detail?: EventDetailData
  revision?: string
  operation?: 'reload' | 'attendance'
}

const initialState: Record<string, EventDetail> = {}

const eventDetails = createSlice({
  name: 'eventDetails',
  initialState,
  reducers: {
    eventDetailReceived: (state, { payload }: PayloadAction<{
      key: string
      detail: EventDetailData
      revision?: string
      fromCache: boolean
    }>) => {
      const { key, revision, detail, fromCache } = payload
      const entry = state[key]
      if (entry?.operation || entry?.revision !== revision || (fromCache && entry?.detail)) return
      state[key] = { detail, revision }
    },
    eventDetailStarted: (state, { payload }: PayloadAction<{
      key: string
      id: string
      operation: NonNullable<EventDetail['operation']>
      detail?: EventDetailData
    }>) => {
      const { key, id, operation, detail } = payload
      state[key] = { detail: detail ?? state[key]?.detail, revision: id, operation }
    },
    eventDetailSettled: (state, { payload }: PayloadAction<{
      key: string
      id: string
      revision: string
      detail?: EventDetailData
    }>) => {
      const entry = state[payload.key]
      if (entry?.revision !== payload.id) return
      state[payload.key] = { detail: payload.detail ?? entry.detail, revision: payload.revision }
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionPhaseChanged, (state, { payload }) => payload === 'signingOut' ? initialState : state)
  },
})

export const { eventDetailReceived, eventDetailStarted, eventDetailSettled } = eventDetails.actions
export const eventDetailsReducer = eventDetails.reducer
export const selectEventDetail = (state: RootState, key: string) => state.eventDetails[key]
