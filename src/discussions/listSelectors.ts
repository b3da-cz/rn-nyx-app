import { createSelector } from '@reduxjs/toolkit'
import { filterBookmarkSection } from '../lib/bookmarkSections'
import { filterDiscussions } from '../lib/Filtering'
import { applyLocalLastReadToDiscussions } from '../lib/localLastRead'
import { recountDiscussionList } from '../lib/Parser'
import { selectDiscussionList } from '../store/discussionLists'
import { selectBlockedUsers, selectFilters, selectSettings } from '../store/settings'
import type { RootState } from '../store/store'

const selectExcluded = createSelector([selectFilters, selectBlockedUsers], (filters, blocked) => [...filters, ...blocked])
const selectLocalReadEnabled = (state: RootState) => selectSettings(state).isLocalLastReadEnabled
const selectShowingRead = (state: RootState) => selectSettings(state).isShowingReadOnLists
const selectHistory = (state: RootState) => selectDiscussionList(state, 'history')
const selectBookmarks = (state: RootState) => selectDiscussionList(state, 'bookmarks')
const selectBookmarkFilters = (state: RootState) => selectSettings(state).bookmarkSectionFilters
const selectFilterEnabled = (state: RootState) => selectSettings(state).isBookmarkSectionReadFilterEnabled
const selectCategories = (state: RootState) => selectSettings(state).shownCategories
const selectCustomized = (state: RootState) => selectSettings(state).areBookmarkCategoriesCustomized

const selectHistoryRows = createSelector([state => selectHistory(state).data.rows, selectExcluded], (rows, excluded) =>
  recountDiscussionList(filterDiscussions(rows, excluded)),
)
export const selectVisibleHistory = createSelector([
  selectHistoryRows, selectLocalReadEnabled, selectShowingRead,
  // Refresh local unread markers when a list request starts or finishes.
  state => selectHistory(state).requestId, state => selectHistory(state).isLoading,
], (rows, isLocalLastReadEnabled, showingRead, _request, _loading) =>
  filterBookmarkSection(applyLocalLastReadToDiscussions(rows, { isLocalLastReadEnabled }), undefined, showingRead, false),
)

const selectBookmarkGroups = createSelector([state => selectBookmarks(state).data.groups, selectExcluded], (groups, excluded) =>
  groups.map(group => ({
    title: group.category.category_name,
    data: recountDiscussionList(filterDiscussions(group.bookmarks || [], excluded)),
  })),
)

export const selectVisibleBookmarkSections = createSelector([
  selectBookmarkGroups, selectCategories, selectCustomized, selectBookmarkFilters, selectFilterEnabled,
  selectLocalReadEnabled, selectShowingRead, state => selectBookmarks(state).requestId, state => selectBookmarks(state).isLoading,
], (groups, categories, customized, filters, featureOn, isLocalLastReadEnabled, showingRead, _request, _loading) =>
  groups.map(({ title, data }) => {
    const expanded = !customized || categories.includes(title)
    const visible = expanded
      ? filterBookmarkSection(applyLocalLastReadToDiscussions(data, { isLocalLastReadEnabled }), filters[title], showingRead, featureOn)
      : []
    return { title, expanded, data: visible }
  }),
)
