import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit'
import { unreadCountsReducer } from './unreadCounts'
import { localLastReadReducer } from './localLastRead'
import { messageDraftsReducer } from './messageDrafts'
import { settingsReducer } from './settings'
import { discussionRightsReducer } from './discussionRights'
import { discussionPagesReducer } from './discussionPages'
import { discussionListsReducer } from './discussionLists'
import { incomingSharesReducer } from './incomingShares'
import { eventsListReducer } from './eventsList'
import { eventTimelineReducer } from './eventTimeline'
import { eventDetailsReducer } from './eventDetails'
import { llmReducer } from './llm'
import { notepadReducer } from './notepad'
import { feedsReducer } from './feeds'
import { galleryReducer } from './gallery'
import { postListsReducer } from './postLists'
import { sessionReducer, type SessionRuntime } from './session'

export const createAppStore = (sessionRuntime: SessionRuntime = {}) => {
  const listeners = createListenerMiddleware()
  return configureStore({
    reducer: {
      unreadCounts: unreadCountsReducer,
      localLastRead: localLastReadReducer,
      messageDrafts: messageDraftsReducer,
      settings: settingsReducer,
      session: sessionReducer,
      discussionLists: discussionListsReducer,
      discussionPages: discussionPagesReducer,
      discussionRights: discussionRightsReducer,
      gallery: galleryReducer,
      postLists: postListsReducer,
      feeds: feedsReducer,
      eventsList: eventsListReducer,
      eventTimeline: eventTimelineReducer,
      eventDetails: eventDetailsReducer,
      notepad: notepadReducer,
      llm: llmReducer,
      incomingShares: incomingSharesReducer,
    },
    middleware: getDefaultMiddleware => getDefaultMiddleware({ thunk: { extraArgument: sessionRuntime } }).prepend(listeners.middleware),
  })
}

export type RootState = ReturnType<ReturnType<typeof createAppStore>['getState']>
export type AppDispatch = ReturnType<typeof createAppStore>['dispatch']
