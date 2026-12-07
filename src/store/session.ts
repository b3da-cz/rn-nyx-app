import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { Nyx } from '../lib/Nyx'
import type { RootState } from './store'

export type SessionPhase = 'booting' | 'signedOut' | 'requesting' | 'confirmation' | 'confirming' | 'signedIn' | 'signingOut'

type SessionState = { phase: SessionPhase }

const session = createSlice({
  name: 'session',
  initialState: { phase: 'booting' } as SessionState,
  reducers: {
    sessionPhaseChanged: (_state, { payload }: PayloadAction<SessionPhase>) => ({ phase: payload }),
  },
})

export type SessionRuntime = {
  authReadFailed?: boolean
  eventAttendance?: Map<string, Promise<void>>
  eventDetailReadOrder?: number
  draftFlushTimer?: ReturnType<typeof setTimeout>
  client?: Nyx
  bootstrap?: Promise<void>
  stopUnreadCounts?: () => void
  stopCustomLists?: () => void
  stopLlm?: () => void
  stopLogout?: () => void
}

export const { sessionPhaseChanged } = session.actions
export const sessionReducer = session.reducer
export const selectSessionPhase = (state: RootState) => state.session.phase
export const selectIsSignedIn = (state: RootState) => selectSessionPhase(state) === 'signedIn'
