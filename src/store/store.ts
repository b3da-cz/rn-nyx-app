import { configureStore } from '@reduxjs/toolkit'
import { unreadCountsReducer } from './unreadCounts'
import { localLastReadReducer } from './localLastRead'
import { messageDraftsReducer } from './messageDrafts'
import { settingsReducer } from './settings'
import { discussionRightsReducer } from './discussionRights'
import { discussionPagesReducer } from './discussionPages'
import { discussionListsReducer } from './discussionLists'
import { incomingSharesReducer } from './incomingShares'
import { feedsReducer } from './feeds'
import { postListsReducer } from './postLists'
import { sessionReducer, type SessionRuntime } from './session'

export const createAppStore = (sessionRuntime: SessionRuntime = {}) => configureStore({
  reducer: {
    unreadCounts: unreadCountsReducer,
    localLastRead: localLastReadReducer,
    messageDrafts: messageDraftsReducer,
    settings: settingsReducer,
    session: sessionReducer,
    discussionLists: discussionListsReducer,
    discussionPages: discussionPagesReducer,
    discussionRights: discussionRightsReducer,
    postLists: postListsReducer,
    feeds: feedsReducer,
    incomingShares: incomingSharesReducer,
  },
  middleware: getDefaultMiddleware => getDefaultMiddleware({ thunk: { extraArgument: sessionRuntime } }),
})

export type RootState = ReturnType<ReturnType<typeof createAppStore>['getState']>
export type AppDispatch = ReturnType<typeof createAppStore>['dispatch']
