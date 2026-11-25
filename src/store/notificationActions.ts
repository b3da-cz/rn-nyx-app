import { beginFeedRequest, saveFeed } from '../feeds/feedRequests'
import { readFeedCache } from '../lib/discussionCacheIo'
import { notificationNeedsPrepare, reconcileNotifications, rememberNotifications } from '../lib/feedCache'
import type { Nyx } from '../lib/Nyx'
import { prepareNotifications } from '../lib/Parser'
import { t } from '../lib/Strings'
import { selectFeed } from './feeds'
import type { SessionRuntime } from './session'
import { selectSettings } from './settings'
import type { AppDispatch, RootState } from './store'

const copyPost = (post: any) => post && ({ ...post, parsed: post.parsed && { ...post.parsed } })

export const loadNotifications = (nyx: Nyx, fontSize: number, force = false) =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    const key = 'notifications'
    const request = beginFeedRequest(nyx, key, t('notifications'), force, dispatch, getState, runtime)
    if (!request) return
    const config = selectSettings(getState())
    let visible = selectFeed(getState(), key).items
    let fallback = false
    nyx.holdErrors()
    try {
      if (config.isDiscussionCacheEnabled && !visible.length) {
        const cached = (await readFeedCache().catch(() => null))?.notifications
        if (!request.isCurrent()) return
        if (cached?.posts.length) {
          visible = cached.posts
          request.publish({ items: visible, keepLoading: true })
        }
      }
      const response = await nyx.api.getNotifications()
      if (!request.isCurrent()) return
      request.trackResponse()
      if (response.error || !Array.isArray(response.notifications)) {
        fallback = !!visible.length
        return
      }
      const latest = selectFeed(getState(), key).items
      const merged = reconcileNotifications(latest, response.notifications)
      const pending = merged.items.filter(notificationNeedsPrepare)
      let posts = merged.changed ? merged.items : latest
      if (pending.length) {
        const inputs = pending.map(item => ({
          ...item,
          data: copyPost(item.data),
          details: item.details && { ...item.details, replies: item.details.replies?.map(copyPost) },
        }))
        const prepared = await prepareNotifications(inputs, fontSize, config.imageDownloadMaxKb, request.track)
        if (!request.isCurrent()) return
        const replacements = new Map(pending.map((item, i) => [item, prepared[i]]))
        posts = merged.items.map(item => replacements.get(item) || item)
      }
      request.publish({ items: posts, fetchedAt: Date.now() })
      saveFeed(getState, request.isCurrent, store => rememberNotifications(store, posts, response.context?.user?.notifications_unread))
    } catch (error) {
      fallback = !!visible.length
      console.warn(error)
    } finally {
      request.publish()
      nyx.releaseErrors(fallback)
    }
  }
