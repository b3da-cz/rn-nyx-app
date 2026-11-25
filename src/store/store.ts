import { configureStore } from '@reduxjs/toolkit'
import { unreadCountsReducer } from './unreadCounts'
import { settingsReducer } from './settings'
import { sessionReducer, type SessionRuntime } from './session'

export const createAppStore = (sessionRuntime: SessionRuntime = {}) => configureStore({
  reducer: { unreadCounts: unreadCountsReducer, settings: settingsReducer, session: sessionReducer },
  middleware: getDefaultMiddleware => getDefaultMiddleware({ thunk: { extraArgument: sessionRuntime } }),
})

export type RootState = ReturnType<ReturnType<typeof createAppStore>['getState']>
export type AppDispatch = ReturnType<typeof createAppStore>['dispatch']
