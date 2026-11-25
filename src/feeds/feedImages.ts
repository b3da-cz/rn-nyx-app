import { shallowEqual } from 'react-redux'
import { revealImageInPosts } from '../lib/LayoutHelper'
import type { Nyx } from '../lib/Nyx'
import { notificationPosts } from '../lib/Parser'
import { customListImagesRevealed, feedPublished, selectCustomLists, selectFeed, type FeedKey } from '../store/feeds'
import type { SessionRuntime } from '../store/session'
import type { AppDispatch, RootState } from '../store/store'

type ImageTarget = { key: FeedKey } | { listId: string }
const queues = new WeakMap<Nyx, Promise<void>>()

async function revealPosts(posts: any[], image: unknown, fontSize: number) {
  const inputs = posts.map(post => ({ ...post, parsed: post.parsed && { ...post.parsed } }))
  const updated = await revealImageInPosts(inputs, image, fontSize)
  return updated.map((post, i) => shallowEqual(post.parsed, posts[i]?.parsed) ? posts[i] : post)
}

async function revealItems(items: any[], image: unknown, fontSize: number, notifications: boolean) {
  if (!notifications) return revealPosts(items, image, fontSize)
  const flat = notificationPosts(items)
  const revealed = await revealPosts(flat, image, fontSize)
  const replacements = new Map(flat.map((post, i) => [post, revealed[i]]))
  return items.map(item => {
    const data = replacements.get(item.data) || item.data
    const oldReplies = item.details?.replies
    const replies = oldReplies?.map(reply => replacements.get(reply) || reply)
    const changed = replies?.some((reply, i) => reply !== oldReplies[i])
    return data === item.data && !changed ? item : {
      ...item, data, ...(changed ? { details: { ...item.details, replies } } : {}),
    }
  })
}

export const revealFeedImage = (nyx: Nyx, target: ImageTarget, image: unknown, fontSize: number) =>
  (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    const read = () => 'key' in target ? selectFeed(getState(), target.key).items :
      selectCustomLists(getState()).find(list => list.id === target.listId)?.posts
    const reveal = async () => {
      if (runtime.client !== nyx) return
      const original = read()
      if (!original?.length) return
      const items = await revealItems(original, image, fontSize, 'key' in target && target.key === 'notifications')
      if (runtime.client !== nyx || read() !== original || items.every((item, i) => item === original[i])) return
      if ('key' in target) {
        const entry = selectFeed(getState(), target.key)
        dispatch(feedPublished({ key: target.key, id: entry.id, items, keepLoading: entry.fetching }))
      } else {
        dispatch(customListImagesRevealed({ id: target.listId, posts: items }))
      }
    }
    const queued = (queues.get(nyx) || Promise.resolve()).then(reveal).catch(error => console.warn(error))
    queues.set(nyx, queued)
    return queued
  }
