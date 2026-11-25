import { configureStore } from '@reduxjs/toolkit'
import { unreadCountsReducer } from './unreadCounts'

export const createAppStore = () => configureStore({
  reducer: { unreadCounts: unreadCountsReducer },
})

export type RootState = ReturnType<ReturnType<typeof createAppStore>['getState']>
export type AppDispatch = ReturnType<typeof createAppStore>['dispatch']
