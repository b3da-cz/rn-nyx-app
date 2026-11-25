import { shallowEqual } from 'react-redux'
import { revealImageInPosts } from '../lib/LayoutHelper'
import type { Nyx } from '../lib/Nyx'
import { postListImagesRevealed, selectPostList, type PostListKind } from './postLists'
import type { SessionRuntime } from './session'
import type { AppDispatch, RootState } from './store'

const queues = new WeakMap<Nyx, Promise<void>>()

export const revealPostListImage = (nyx: Nyx, kind: PostListKind, id: string, image: unknown, fontSize: number) =>
  (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    const reveal = async () => {
      const getList = () => selectPostList(getState(), kind)
      const isCurrent = () => runtime.client === nyx && getList().id === id
      if (!isCurrent()) return
      const original = getList().posts
      // The layout helpers write offsets and dimensions to their inputs.
      const inputs = original.map(post => ({ ...post, parsed: post.parsed && { ...post.parsed } }))
      const revealed = await revealImageInPosts(inputs, image, fontSize)
      if (!isCurrent()) return
      const current = getList().posts
      if (current !== original) return
      const posts = revealed.map((post, index) =>
        shallowEqual(post.parsed, original[index].parsed) ? original[index] : post,
      )
      if (posts.some((post, index) => post !== original[index])) {
        dispatch(postListImagesRevealed({ kind, id, posts }))
      }
    }
    const queued = (queues.get(nyx) || Promise.resolve()).then(reveal).catch(error => console.warn(error))
    queues.set(nyx, queued)
    return queued
  }
