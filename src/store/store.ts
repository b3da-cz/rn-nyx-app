import { configureStore } from '@reduxjs/toolkit'
import { unreadCountsReducer } from './unreadCounts'
import { settingsReducer } from './settings'

export const createAppStore = () => configureStore({
  reducer: { unreadCounts: unreadCountsReducer, settings: settingsReducer },
})

export type RootState = ReturnType<ReturnType<typeof createAppStore>['getState']>
export type AppDispatch = ReturnType<typeof createAppStore>['dispatch']
