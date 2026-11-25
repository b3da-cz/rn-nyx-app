import type { AppSettings } from '../settings/config'
import { bookmarkFetchIncludesSeen, nextBookmarkSectionReadFilter } from '../lib/bookmarkSections'
import { hasAnyLocalLastRead } from '../lib/localLastRead'
import { saveSettings } from '../store/settingsActions'
import type { DiscussionListKind } from '../store/discussionLists'

export function shouldFetchSeen(kind: DiscussionListKind, config: AppSettings) {
  if (hasAnyLocalLastRead(config)) return true
  if (kind === 'history') return config.isShowingReadOnLists
  return bookmarkFetchIncludesSeen(
    config.isBookmarkSectionReadFilterEnabled,
    config.isShowingReadOnLists,
    config.bookmarkSectionFilters,
  )
}

export const toggleReadOnLists = () =>
  saveSettings(config => ({ isShowingReadOnLists: !config.isShowingReadOnLists }))

export const toggleBookmarkCategory = (title: string, available: string[]) => saveSettings(config => {
  const expanded = config.areBookmarkCategoriesCustomized ? config.shownCategories : available
  return {
    areBookmarkCategoriesCustomized: true,
    shownCategories: expanded.includes(title) ? expanded.filter(category => category !== title) : [...expanded, title],
  }
})

export const cycleBookmarkFilter = (title: string) => saveSettings(config => {
  if (!config.isBookmarkSectionReadFilterEnabled) return {}
  const bookmarkSectionFilters = { ...config.bookmarkSectionFilters }
  const next = nextBookmarkSectionReadFilter(bookmarkSectionFilters[title])
  if (next === 'all') delete bookmarkSectionFilters[title]
  else bookmarkSectionFilters[title] = next
  return { bookmarkSectionFilters }
})
