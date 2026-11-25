import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { Context } from 'nyx-api'
import type { NyxEventsApi } from '../lib/NyxEventsApi'
import type { AppDispatch, RootState } from './store'

const initialState = { mail: 0, notifications: 0 }

const unreadCounts = createSlice({
  name: 'unreadCounts',
  initialState,
  reducers: {
    countsReceived: (_state, action: PayloadAction<typeof initialState>) => action.payload,
    countsCleared: () => initialState,
  },
})

export const unreadCountsReducer = unreadCounts.reducer
export const selectUnreadMail = (state: RootState) => state.unreadCounts.mail
export const selectUnreadNotifications = (state: RootState) => state.unreadCounts.notifications

export function subscribeUnreadCounts(source: NyxEventsApi['onContextUpdate'], dispatch: AppDispatch) {
  const { countsReceived, countsCleared } = unreadCounts.actions
  let active = true
  const observer = source.subscribe().then((context?: Context) => {
    if (active) {
      dispatch(countsReceived({
        mail: context?.user?.mail_unread || 0,
        notifications: context?.user?.notifications_unread || 0,
      }))
    }
  })

  return () => {
    if (!active) return
    active = false
    observer.unsubscribe()
    dispatch(countsCleared())
  }
}
