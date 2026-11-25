import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { SharedData } from '../lib/shareReceiver'
import { sessionPhaseChanged } from './session'
import type { AppDispatch, RootState } from './store'

export type ShareDestination = { type: 'mail' } | { type: 'discussion'; discussionId: number }
type PendingShare = { data: SharedData; destination?: ShareDestination }
const initialState = { pending: [] as PendingShare[], received: [] as string[] }

const shares = createSlice({
  name: 'incomingShares',
  initialState,
  reducers: {
    shareReceived(state, { payload }: PayloadAction<SharedData>) {
      if (!payload.id || state.received.includes(payload.id) || state.pending.some(share => share.data.id === payload.id)) return
      state.received = [...state.received.slice(-63), payload.id]
      state.pending.push({ data: payload })
    },
    shareRouted(state, { payload }: PayloadAction<{ id: string; destination: ShareDestination }>) {
      const share = state.pending.find(item => item.data.id === payload.id)
      if (share && !share.destination) share.destination = payload.destination
    },
    shareRemoved(state, { payload }: PayloadAction<string>) {
      state.pending = state.pending.filter(item => item.data.id !== payload)
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionPhaseChanged, (state, { payload }) => payload === 'signingOut' ? initialState : state)
  },
})

export const incomingSharesReducer = shares.reducer
export const { shareReceived, shareRemoved } = shares.actions
export const selectIncomingShare = ({ incomingShares }: RootState) =>
  incomingShares.pending.find(item => !item.destination)?.data || null

export const assignShareDestination = (id: string, destination: ShareDestination) =>
  (dispatch: AppDispatch, getState: () => RootState) => {
    const share = getState().incomingShares.pending.find(item => item.data.id === id)
    if (!share || share.destination || share.data.purpose === 'open') return false
    const target: ShareDestination = destination.type === 'mail' ? { type: 'mail' } :
      { type: 'discussion', discussionId: destination.discussionId }
    dispatch(shares.actions.shareRouted({ id, destination: target }))
    return true
  }

export const claimShare = (id: string, destination: ShareDestination | 'open') =>
  (dispatch: AppDispatch, getState: () => RootState) => {
    const share = getState().incomingShares.pending.find(item => item.data.id === id)
    if (!share) return
    if (destination === 'open') {
      if (share.data.purpose !== 'open') return
    } else if (share.destination?.type !== destination.type ||
      (destination.type === 'discussion' && (share.destination.type !== 'discussion' ||
        Number(share.destination.discussionId) !== Number(destination.discussionId)))) return
    dispatch(shareRemoved(id))
    return share.data
  }
