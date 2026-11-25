import { findCachedDiscussion, forgetCachedPost, putCachedDiscussion } from '../lib/discussionCache'
import { updateDiscussionCache } from '../lib/discussionCacheIo'
import { runSettingsOperation, settingsGeneration } from '../settings/persistence'
import { discussionPostChanged, selectDiscussionPage } from './discussionPages'
import type { AppDispatch, RootState } from './store'

export const deleteDiscussionPost = (scope: string, postId: string | number) =>
  (dispatch: AppDispatch, getState: () => RootState) => {
    const page = selectDiscussionPage(getState(), scope)
    if (!page?.discussionId) return
    const { discussionId } = page
    dispatch(discussionPostChanged({ discussionId, postId, patch: null }))
    const generation = settingsGeneration()
    runSettingsOperation(async () => {
      if (generation !== settingsGeneration()) return
      await updateDiscussionCache(cache => {
        const entry = findCachedDiscussion(cache, discussionId)
        return entry ? putCachedDiscussion(cache, forgetCachedPost(entry, postId)) : cache
      })
    }).catch(error => console.warn(error))
  }
