import { beginFeedRequest, prepareMissingPosts, saveFeed } from '../feeds/feedRequests'
import { readFeedCache } from '../lib/discussionCacheIo'
import { reconcilePosts, rememberReminders } from '../lib/feedCache'
import { filterDiscussions, filterPostsByContent } from '../lib/Filtering'
import type { Nyx } from '../lib/Nyx'
import { t } from '../lib/Strings'
import { reminderRemoved, selectFeed } from './feeds'
import type { SessionRuntime } from './session'
import { selectBlockedUsers, selectFilters, selectSettings } from './settings'
import type { AppDispatch, RootState } from './store'

type ReminderFeed = 'bookmarks' | 'reminderMail'

function writeReminders(getState: () => RootState, key: ReminderFeed, items: any[], valid: () => boolean) {
  saveFeed(getState, valid, store => rememberReminders(
    store,
    key === 'bookmarks' ? items : store.reminders?.bookmarks,
    key === 'reminderMail' ? items : store.reminders?.mail,
  ))
}

export const loadReminders = (nyx: Nyx, fontSize: number, key: ReminderFeed) =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    const request = beginFeedRequest(nyx, key, t('reminders.title'), true, dispatch, getState, runtime)
    if (!request) return
    const config = selectSettings(getState())
    const type = key === 'bookmarks' ? 'bookmarks' : 'mail'
    let visible = selectFeed(getState(), key).items
    let fallback = false
    nyx.holdErrors()
    try {
      if (config.isDiscussionCacheEnabled && !visible.length) {
        const cached = (await readFeedCache().catch(() => null))?.reminders?.[type]
        if (!request.isCurrent()) return
        if (cached?.length) {
          visible = cached
          request.publish({ items: visible, keepLoading: true })
        }
      }
      const response = await nyx.api.getReminders(type)
      if (!request.isCurrent()) return
      request.trackResponse()
      if (response.error || !Array.isArray(response.posts)) {
        fallback = !!visible.length
        return
      }
      const filters = [...selectFilters(getState()), ...selectBlockedUsers(getState())]
      const incoming = filterPostsByContent(filterDiscussions(response.posts, filters), filters)
      const merged = reconcilePosts(selectFeed(getState(), key).items, incoming)
      const posts = await prepareMissingPosts(merged.items, fontSize, config.imageDownloadMaxKb, request.track)
      if (!request.isCurrent()) return
      const currentIds = new Set(selectFeed(getState(), key).items.map(post => post.id))
      const removed = new Set(visible.filter(post => !currentIds.has(post.id)).map(post => post.id))
      const items = posts.filter(post => !removed.has(post.id))
      request.publish({ items, fetchedAt: Date.now() })
      writeReminders(getState, key, items, request.isCurrent)
    } catch (error) {
      fallback = !!visible.length
      console.warn(error)
    } finally {
      request.publish()
      nyx.releaseErrors(fallback)
    }
  }

export const removeReminder = (nyx: Nyx, key: ReminderFeed, id: number | string) =>
  (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    if (runtime.client !== nyx) return
    dispatch(reminderRemoved({ key, id }))
    writeReminders(getState, key, selectFeed(getState(), key).items, () => runtime.client === nyx)
  }

