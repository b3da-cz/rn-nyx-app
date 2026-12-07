import { nanoid } from '@reduxjs/toolkit'
import type { Nyx } from '../lib/Nyx'
import { hydrateLocalLastRead } from './localLastReadActions'
import { rememberBookmarksOnList, rememberHistoryOnList } from '../lib/discussionCache'
import { readDiscussionListCache, updateDiscussionListCache } from '../lib/discussionCacheIo'
import { shouldFetchSeen } from '../discussions/listPreferences'
import { runSettingsOperation, settingsGeneration } from '../settings/persistence'
import { listCacheLoaded, listFinished, listRequested, selectDiscussionList, selectDiscussionListsLastVisited, type DiscussionListData, type DiscussionListKind } from './discussionLists'
import { selectSettings } from './settings'
import type { SessionRuntime } from './session'
import type { AppDispatch, RootState } from './store'

const FRESH_FOR_MS = 60_000

async function fetchList(
  nyx: Nyx,
  kind: DiscussionListKind,
  includeSeen: boolean,
): Promise<{ data: DiscussionListData; reminderCount: number } | undefined> {
  if (kind === 'history') {
    const response = await nyx.api.getHistory(includeSeen)
    if (response.error || !Array.isArray(response.discussions)) return
    return { data: { rows: response.discussions, groups: [] }, reminderCount: 0 }
  }
  const response = await nyx.api.getBookmarks(includeSeen)
  if (response.error || !Array.isArray(response.bookmarks)) return
  return { data: { rows: [], groups: response.bookmarks }, reminderCount: response.reminder_count || 0 }
}

export const loadDiscussionList = (nyx: Nyx, kind: DiscussionListKind, forceRefresh = false) =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    if (runtime.client !== nyx) return
    const generation = settingsGeneration()
    await dispatch(hydrateLocalLastRead())
    if (runtime.client !== nyx || generation !== settingsGeneration()) return
    const state = getState()
    const config = selectSettings(state)
    const includeSeen = shouldFetchSeen(kind, state)
    const previous = selectDiscussionList(state, kind)
    const force = forceRefresh || selectDiscussionListsLastVisited(state) > previous.fetchedAt
    if (previous.isLoading && previous.includeSeen === includeSeen) return
    const isFresh = previous.fetchedAt && Date.now() - previous.fetchedAt < FRESH_FOR_MS
    if (!previous.isLoading && !force && isFresh && previous.fetchedIncludesSeen === includeSeen) return

    const id = nanoid()
    const request = { kind, id }
    const isCurrent = () => runtime.client === nyx &&
      generation === settingsGeneration() && selectDiscussionList(getState(), kind).requestId === id
    dispatch(listRequested({ ...request, includeSeen, force }))

    const loadCache = async () => {
      if (!config.isDiscussionCacheEnabled || !selectSettings(getState()).isDiscussionCacheEnabled) return
      const cached = await readDiscussionListCache().catch(() => undefined)
      if (!isCurrent() || !selectSettings(getState()).isDiscussionCacheEnabled) return
      const rows = kind === 'history' ? cached?.history?.discussions || [] : []
      const groups = kind === 'bookmarks' ? cached?.bookmarks?.bookmarks || [] : []
      if (rows.length || groups.length) return { rows, groups }
    }
    const initialCache = previous.fetchedAt ? undefined : loadCache().then(data => {
      if (data) dispatch(listCacheLoaded({ ...request, data }))
    })
    nyx.holdErrors()
    let servedFromCache = false
    try {
      const result = await fetchList(nyx, kind, includeSeen).catch(() => undefined)
      if (!isCurrent()) return
      if (!result) {
        await initialCache
        if (!isCurrent()) return
        const { data } = selectDiscussionList(getState(), kind)
        const hasRows = data.rows.length || data.groups.some(group => group.bookmarks?.length)
        const fallback = !hasRows && !initialCache ? await loadCache() : undefined
        if (!isCurrent()) return
        servedFromCache = !!(fallback || data.rows.length || data.groups.length)
        dispatch(listFinished({ ...request, data: fallback }))
        return
      }
      let data = result.data
      if (kind === 'bookmarks' && !includeSeen) {
        // Keep empty category headers so users can still change their section filter.
        const seenTitles = new Set(data.groups.map(group => group.category.category_name))
        const existing = selectDiscussionList(getState(), kind).data.groups
        const emptyGroups = existing.filter(group => !seenTitles.has(group.category.category_name))
          .map(group => ({ category: group.category, bookmarks: [] }))
        data = { ...data, groups: [...data.groups, ...emptyGroups] }
      }
      dispatch(listFinished({ ...request, data, fetchedAt: Date.now() }))
      if (config.isDiscussionCacheEnabled && selectSettings(getState()).isDiscussionCacheEnabled) {
        void runSettingsOperation(() => updateDiscussionListCache(list => {
          if (!isCurrent()) return list
          return kind === 'history'
            ? rememberHistoryOnList(list, result.data.rows, includeSeen)
            : rememberBookmarksOnList(list, result.data.groups, result.reminderCount, includeSeen)
        })).catch(error => console.warn(error))
      }
    } finally {
      nyx.releaseErrors(servedFromCache)
    }
  }
