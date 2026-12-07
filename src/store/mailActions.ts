import { beginFeedRequest, prepareMissingPosts, saveFeed } from '../feeds/feedRequests'
import { readFeedCache } from '../lib/discussionCacheIo'
import { mailCacheKey, reconcileMailMessages, rememberMailPage } from '../lib/feedCache'
import type { Nyx } from '../lib/Nyx'
import { t } from '../lib/Strings'
import { mailFeedKey, mailRecipientSelected, selectFeed, selectMailConversations, selectMailRecipient } from './feeds'
import type { SessionRuntime } from './session'
import { selectSettings } from './settings'
import type { AppDispatch, RootState } from './store'

export const loadMail = (nyx: Nyx, fontSize: number, options: { recipient?: string; force?: boolean; older?: boolean; replace?: boolean } = {}) =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    const recipient = options.recipient || selectMailRecipient(getState())
    const key = mailFeedKey(recipient)
    const current = selectFeed(getState(), key)
    const from = options.older && !current.end ? current.items[current.items.length - 1]?.id : undefined
    if (options.older && !from) return
    const request = beginFeedRequest(nyx, key, t('mail'), !!(options.force || options.older), dispatch, getState, runtime, options.replace)
    if (!request) return
    const config = selectSettings(getState())
    let visible = current.items
    let fallback = false
    nyx.holdErrors()
    try {
      if (!visible.length && config.isDiscussionCacheEnabled) {
        const cache = await readFeedCache().catch(() => null)
        if (!request.isCurrent()) return
        const page = cache?.mail?.pages[mailCacheKey(recipient)] || cache?.mail?.pages.all
        const cached = cache?.mail?.pages[mailCacheKey(recipient)]
        if (cached?.messages.length) visible = cached.messages
        if (page) request.publish({ items: visible, conversations: page.conversations, keepLoading: true })
      }
      const params: string[] = []
      if (recipient !== 'all') params.push(`user=${encodeURIComponent(recipient)}`)
      if (from) params.push('order=older_than', `from_id=${from}`)
      const response = await nyx.api.getMail(params.length ? `?${params.join('&')}` : '')
      if (!request.isCurrent()) return
      request.trackResponse()
      if (response.error || !Array.isArray(response.posts)) {
        fallback = !!visible.length
        return
      }
      // Read the latest visible items so a reveal or reminder update survives pagination.
      const latest = selectFeed(getState(), key).items
      const base = latest.length ? latest : visible
      const existing = new Set(base.map(post => String(post.id)))
      const older = from ? response.posts.filter(post => {
        const id = String(post.id)
        if (existing.has(id)) return false
        existing.add(id)
        return true
      }) : []
      const merged = from ? [...base, ...older] : reconcileMailMessages(base, response.posts).items
      const prepared = await prepareMissingPosts(merged, fontSize, config.imageDownloadMaxKb, request.track)
      if (!request.isCurrent()) return
      const currentItems = selectFeed(getState(), key).items
      const currentById = new Map(currentItems.map(post => [String(post.id), post]))
      const baseById = new Map(base.map(post => [String(post.id), post]))
      const items = prepared.map(post => {
        const saved = currentById.get(String(post.id))
        return saved && saved !== baseById.get(String(post.id)) ? saved : post
      })
      const conversations = response.conversations || selectMailConversations(getState())
      request.publish({ items, conversations, fetchedAt: from ? undefined : Date.now(), end: !!from && !older.length })
      saveFeed(getState, request.isCurrent, store => rememberMailPage(store, mailCacheKey(recipient), conversations, items))
    } catch (error) {
      fallback = !!visible.length
      console.warn(error)
    } finally {
      request.publish()
      nyx.releaseErrors(fallback)
    }
  }

export const selectMailConversation = (nyx: Nyx, fontSize: number, recipient: string) =>
  (dispatch: AppDispatch, _getState: () => RootState, runtime: SessionRuntime) => {
    if (runtime.client !== nyx) return
    dispatch(mailRecipientSelected(recipient))
    return dispatch(loadMail(nyx, fontSize, { recipient }))
  }

export const openMailInbox = (nyx: Nyx, fontSize: number) =>
  (dispatch: AppDispatch, _getState: () => RootState, runtime: SessionRuntime) => {
    if (runtime.client !== nyx) return
    dispatch(mailRecipientSelected('all'))
    return dispatch(loadMail(nyx, fontSize, { recipient: 'all', force: true, replace: true }))
  }

export const refreshLatestMail = (nyx: Nyx, fontSize: number) =>
  async (dispatch: AppDispatch, getState: () => RootState) => {
    const recipient = selectMailRecipient(getState())
    await Promise.all([
      dispatch(loadMail(nyx, fontSize, { recipient: 'all', force: true, replace: true })),
      recipient !== 'all' && dispatch(loadMail(nyx, fontSize, { recipient, force: true, replace: true })),
    ])
  }
