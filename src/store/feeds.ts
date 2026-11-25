import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { CustomReminderList } from '../lib/customReminders'
import { emptyFetchProgress, reduceFetchProgress, type FetchProgressEvent } from '../lib/fetchProgress'
import { mailCacheKey } from '../lib/feedCache'
import { sessionPhaseChanged } from './session'
import type { RootState } from './store'

export const mailFeedKey = (recipient: string) => `mail:${mailCacheKey(recipient)}` as const
export type FeedKey = ReturnType<typeof mailFeedKey> | 'notifications' | 'bookmarks' | 'reminderMail'
export type FeedRequest = { key: FeedKey; id: string }
export const emptyFeed = {
  id: '',
  items: [] as any[],
  fetching: false,
  progress: emptyFetchProgress(),
  fetchedAt: 0,
  end: false,
}

const initialState = {
  entries: {} as Partial<Record<FeedKey, typeof emptyFeed>>,
  recipient: 'all',
  conversations: [] as any[],
  customLists: [] as CustomReminderList[],
}

const feeds = createSlice({
  name: 'feeds',
  initialState,
  reducers: {
    mailRecipientSelected(state, { payload }: PayloadAction<string>) {
      state.recipient = payload
    },
    feedRequested(state, { payload }: PayloadAction<FeedRequest & { event: FetchProgressEvent }>) {
      state.entries[payload.key] = {
        ...(state.entries[payload.key] || emptyFeed),
        id: payload.id,
        fetching: true,
        progress: reduceFetchProgress(emptyFetchProgress(), payload.event),
      }
      if (payload.key.startsWith('mail:')) {
        const mail = Object.keys(state.entries).filter(key => key.startsWith('mail:')) as FeedKey[]
        if (mail.length > 12) {
          const removable = mail.filter(key => key !== payload.key && key !== mailFeedKey(state.recipient) && key !== mailFeedKey('all'))
          removable.sort((a, b) => (state.entries[a]?.fetchedAt || 0) - (state.entries[b]?.fetchedAt || 0))
          delete state.entries[removable[0]]
        }
      }
    },
    feedProgressed(state, { payload }: PayloadAction<FeedRequest & { event: FetchProgressEvent }>) {
      const entry = state.entries[payload.key]
      if (entry?.id === payload.id) entry.progress = reduceFetchProgress(entry.progress, payload.event)
    },
    feedPublished(state, { payload }: PayloadAction<FeedRequest & {
      items?: any[]; conversations?: any[]; fetchedAt?: number; end?: boolean; keepLoading?: boolean
    }>) {
      const entry = state.entries[payload.key]
      if (!entry || entry.id !== payload.id) return
      if (payload.items) entry.items = payload.items
      if (payload.conversations && (payload.key === mailFeedKey('all') ||
        (payload.key === mailFeedKey(state.recipient) && payload.conversations.length))) {
        state.conversations = payload.conversations
      }
      if (payload.fetchedAt) entry.fetchedAt = payload.fetchedAt
      if (payload.end !== undefined) entry.end = payload.end
      entry.fetching = !!payload.keepLoading
    },
    mailReminderChanged(state, { payload }: PayloadAction<{ id: number | string; reminder: boolean }>) {
      for (const [key, entry] of Object.entries(state.entries)) {
        if (!key.startsWith('mail:') || !entry) continue
        const post = entry.items.find(item => item.id === payload.id)
        if (post) post.reminder = payload.reminder
      }
    },
    reminderRemoved(state, { payload }: PayloadAction<{ key: 'bookmarks' | 'reminderMail'; id: number | string }>) {
      const entry = state.entries[payload.key]
      if (entry) entry.items = entry.items.filter(post => post.id !== payload.id)
    },
    customListsLoaded(state, { payload }: PayloadAction<CustomReminderList[]>) {
      state.customLists = payload
    },
    customListImagesRevealed(state, { payload }: PayloadAction<{ id: string; posts: any[] }>) {
      const list = state.customLists.find(item => item.id === payload.id)
      if (list) list.posts = payload.posts
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionPhaseChanged, (state, { payload }) => payload === 'signingOut' ? initialState : state)
  },
})

export const feedsReducer = feeds.reducer
export const {
  mailRecipientSelected, feedRequested, feedProgressed, feedPublished,
  mailReminderChanged, reminderRemoved, customListsLoaded, customListImagesRevealed,
} = feeds.actions
export const selectFeed = (state: RootState, key: FeedKey) => state.feeds.entries[key] || emptyFeed
export const selectMailRecipient = ({ feeds }: RootState) => feeds.recipient
export const selectMailConversations = ({ feeds }: RootState) => feeds.conversations
export const selectCustomLists = ({ feeds }: RootState) => feeds.customLists
