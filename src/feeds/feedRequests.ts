import { nanoid } from '@reduxjs/toolkit'
import { updateFeedCache } from '../lib/discussionCacheIo'
import type { FeedCacheStore } from '../lib/feedCache'
import type { FetchProgressEvent } from '../lib/fetchProgress'
import type { Nyx } from '../lib/Nyx'
import { preparePosts } from '../lib/Parser'
import { runSettingsOperation } from '../settings/persistence'
import { feedProgressed, feedPublished, feedRequested, selectFeed, type FeedKey } from '../store/feeds'
import type { SessionRuntime } from '../store/session'
import { selectSettings } from '../store/settings'
import type { AppDispatch, RootState } from '../store/store'

export function beginFeedRequest(
  nyx: Nyx,
  key: FeedKey,
  label: string,
  force: boolean,
  dispatch: AppDispatch,
  getState: () => RootState,
  runtime: SessionRuntime,
  replace = false,
) {
  if (runtime.client !== nyx) return
  const current = selectFeed(getState(), key)
  if ((current.fetching && !replace) || (!force && current.fetchedAt && Date.now() - current.fetchedAt < 60_000)) return
  const request = { key, id: nanoid() }
  const event = { id: 'request', label, done: 0, total: 1 }
  const isCurrent = () => runtime.client === nyx && selectFeed(getState(), key).id === request.id
  const track = (update: FetchProgressEvent) => {
    if (isCurrent()) dispatch(feedProgressed({ ...request, event: update }))
  }
  dispatch(feedRequested({ ...request, event }))
  return {
    isCurrent,
    track,
    trackResponse: () => track({ ...event, done: 1 }),
    publish: (data: Omit<ReturnType<typeof feedPublished>['payload'], 'id' | 'key'> = {}) => {
      if (isCurrent()) dispatch(feedPublished({ ...request, ...data }))
    },
  }
}

export function saveFeed(getState: () => RootState, valid: () => boolean, save: (store: FeedCacheStore) => FeedCacheStore) {
  if (!selectSettings(getState()).isDiscussionCacheEnabled) return
  void runSettingsOperation(() => updateFeedCache(store => valid() && selectSettings(getState()).isDiscussionCacheEnabled ? save(store) : store))
    .catch(error => console.warn(error))
}

export async function prepareMissingPosts(
  posts: any[],
  fontSize: number,
  limit: number | null,
  track: (event: FetchProgressEvent) => void,
) {
  const pending = posts.filter(post => post && !post.parsed)
  if (!pending.length) return posts
  const prepared = await preparePosts(pending.map(post => ({ ...post })), [], true, fontSize, limit, track)
  const byId = new Map(prepared.map(post => [String(post.id), post]))
  return posts.map(post => byId.get(String(post?.id)) || post)
}
