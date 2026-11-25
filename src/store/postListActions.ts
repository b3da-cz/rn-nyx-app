import { nanoid } from '@reduxjs/toolkit'
import { filterDiscussions, filterPostsByAuthor } from '../lib/Filtering'
import type { FetchProgressEvent } from '../lib/fetchProgress'
import type { Nyx } from '../lib/Nyx'
import { preparePosts } from '../lib/Parser'
import { loadSearch, mergeSearchPosts, type SearchKind } from '../lib/search'
import { t } from '../lib/Strings'
import {
  lastPostsFilterChanged, postListFinished, postListProgressed, postListRequested, queryChanged,
  selectLastPostsFilter, selectPostList, selectSearchQuery, type LastPostsFilter, type PostListKind,
} from './postLists'
import { selectBlockedUsers, selectFilters, selectSettings } from './settings'
import type { AppDispatch, RootState } from './store'
import type { SessionRuntime } from './session'

function startRequest(kind: PostListKind, label: string, dispatch: AppDispatch, getState: () => RootState) {
  const id = nanoid()
  const request = { kind, id }
  const progress = { id: 'request', label, done: 0, total: 1 }
  const isCurrent = () => selectPostList(getState(), kind).id === id
  const track = (event: FetchProgressEvent) => {
    if (isCurrent()) dispatch(postListProgressed({ ...request, progress: event }))
  }
  dispatch(postListRequested({ ...request, progress }))
  return { request, isCurrent, track, trackResponse: () => track({ ...progress, done: 1 }) }
}

export const searchPosts = (nyx: Nyx, fontSize: number, query?: { phrase?: string; kind?: SearchKind }, older = false) =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    if (runtime.client !== nyx) return
    if (query) dispatch(queryChanged({ ...selectSearchQuery(getState()), ...query }))
    const { phrase, kind } = selectSearchQuery(getState())
    const current = selectPostList(getState(), 'search')
    if (phrase.trim().length < 3 || current.isFetching) return
    const fromId = older && kind === 'posts' && !current.postsEnd ? current.posts[current.posts.length - 1]?.id : undefined
    if (older && !fromId) return

    const filters = selectFilters(getState())
    const blocked = selectBlockedUsers(getState())
    const { request, isCurrent, track, trackResponse } = startRequest('search', t('search.title'), dispatch, getState)
    try {
      const sections = await loadSearch(nyx.api, phrase, kind, filters, blocked, fromId)
      if (!isCurrent()) return
      trackResponse()
      if (kind !== 'posts') {
        dispatch(postListFinished({ ...request, sections }))
        return
      }
      const incoming = sections[0]?.data || []
      const previous = fromId ? selectPostList(getState(), 'search').posts : []
      const fresh = mergeSearchPosts(previous, incoming).slice(previous.length)
      const prepared = await preparePosts(fresh.map(post => ({ ...post })), [], true, fontSize, selectSettings(getState()).imageDownloadMaxKb, track)
      if (!isCurrent()) return
      const ready = prepared.filter(post => post.parsed)
      const latest = fromId ? selectPostList(getState(), 'search').posts : []
      dispatch(postListFinished({
        ...request,
        posts: [...latest, ...ready],
        postsEnd: !!fromId && !ready.length,
      }))
    } catch (error) {
      console.warn(error)
      if (isCurrent()) dispatch(postListFinished(request))
    }
  }

const FRESH_FOR_MS = 60_000
export const loadLastPosts = (nyx: Nyx, fontSize: number, force = false, filter?: LastPostsFilter) =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    if (runtime.client !== nyx) return
    if (filter) {
      const previous = selectLastPostsFilter(getState())
      if (previous.minRating !== filter.minRating ||
        previous.isRatedByFriends !== filter.isRatedByFriends || previous.isRatedByMe !== filter.isRatedByMe) {
        dispatch(lastPostsFilterChanged(filter))
      }
    }
    const current = selectPostList(getState(), 'lastPosts')
    if (current.isFetching || (!force && current.fetchedAt && Date.now() - current.fetchedAt < FRESH_FOR_MS)) return
    const { minRating, isRatedByFriends, isRatedByMe } = selectLastPostsFilter(getState())
    const { request, isCurrent, track, trackResponse } = startRequest('lastPosts', t('last'), dispatch, getState)
    try {
      const response = await nyx.api.getLastPosts(minRating, isRatedByFriends, isRatedByMe)
      if (!isCurrent()) return
      trackResponse()
      if (response.error) {
        dispatch(postListFinished(request))
        return
      }
      const state = getState()
      const rawPosts = filterPostsByAuthor(filterDiscussions(response.posts || [], selectFilters(state)), selectBlockedUsers(state))
      const posts = await preparePosts(rawPosts.map(post => ({ ...post })), [], true, fontSize, selectSettings(state).imageDownloadMaxKb, track)
      if (isCurrent()) dispatch(postListFinished({ ...request, posts, fetchedAt: Date.now() }))
    } catch (error) {
      console.warn(error)
      if (isCurrent()) dispatch(postListFinished(request))
    }
  }
