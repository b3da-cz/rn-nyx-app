import { defaultThemeOptions } from '../lib/Theme'
import { normalizeTimelineVisibleDays } from '../lib/eventTimeline'
import { normalizeFingerprintLockMinutes } from '../lib/fingerprintLock'
import { normalizeImageDownloadMaxKb, normalizeImageFileTimeoutMs, normalizeImageSizeTimeoutMs } from '../lib/imageDownload'
import { normalizeDiscussionCacheLimit } from '../lib/discussionCache'
import { normalizeBookmarkSectionFilters } from '../lib/bookmarkSections'
import {
  FETCH_PROGRESS_ENTER_DEFAULT, FETCH_PROGRESS_LISTS_DEFAULT, FETCH_PROGRESS_MORE_DEFAULT,
  normalizeFetchProgressMode, resolveFetchProgressGlobal,
} from '../lib/fetchProgress'
import { resolveStoredLlmProvider } from '../lib/OpenRouter'
import { canonicalLumoModelId, canonicalLumoModelName } from '../lib/lumo'
import { initialSettings, type AppSettings } from './config'
import { normalizeRippleOpacity, normalizeRippleSpeed } from './rippleSettings'

export type LlmCredentials = { openRouterApiKey?: string; openaiApiKey?: string }
export type StoredSettings = Partial<Omit<AppSettings, 'rippleOpacity'>> & LlmCredentials & {
  fcmToken?: string
  rippleOpacity?: AppSettings['rippleOpacity'] | 0
}

export function migrateStoredSettings(stored: StoredSettings): StoredSettings {
  if (stored.rippleOpacity === 0) stored = { ...stored, rippleOpacity: normalizeRippleOpacity(0) }
  const provider = resolveStoredLlmProvider(stored)
  const modelId = canonicalLumoModelId(stored.llmModels?.lumo?.id || stored.selectedLlmModel)
  if (stored.llmProvider === provider && stored.llmProviderChosen &&
    (provider !== 'lumo' || stored.selectedLlmModel === modelId)) {
    return stored
  }

  const selected = { id: modelId, name: canonicalLumoModelName(modelId) }
  return {
    ...stored,
    llmProvider: provider,
    llmProviderChosen: true,
    ...(provider === 'lumo' && {
      selectedLlmModel: selected.id,
      selectedLlmModelName: selected.name,
      llmModels: { ...stored.llmModels, lumo: selected },
    }),
  }
}

export function normalizeSettings(conf: StoredSettings = initialSettings): AppSettings {
  const resolvedProvider = resolveStoredLlmProvider(conf)
  const llmModels = { ...conf.llmModels }
  const lumoId = canonicalLumoModelId(llmModels.lumo?.id || conf.selectedLlmModel)
  if (resolvedProvider === 'lumo') {
    llmModels.lumo = { id: lumoId, name: canonicalLumoModelName(lumoId) }
  } else if (!llmModels[resolvedProvider] && conf.selectedLlmModel) {
    llmModels[resolvedProvider] = {
      id: conf.selectedLlmModel,
      name: conf.selectedLlmModelName || conf.selectedLlmModel,
    }
  }
  return {
    isLoaded: true,
    isImageRippleEnabled: conf.isImageRippleEnabled !== false,
    rippleSpeed: normalizeRippleSpeed(conf.rippleSpeed),
    rippleOpacity: normalizeRippleOpacity(conf.rippleOpacity),
    isBookmarksEnabled: conf.isBookmarksEnabled === undefined ? true : !!conf.isBookmarksEnabled,
    isBottomTabs: conf.isBottomTabs === undefined ? true : !!conf.isBottomTabs,
    isNavbarExpandEnabled:
      conf.isNavbarExpandEnabled === undefined ? false : !!conf.isNavbarExpandEnabled,
    isHistoryEnabled: conf.isHistoryEnabled === undefined ? true : !!conf.isHistoryEnabled,
    isSearchEnabled: conf?.isSearchEnabled !== undefined ? !!conf.isSearchEnabled : true,
    isLastEnabled: conf?.isLastEnabled !== undefined ? !!conf.isLastEnabled : true,
    isRemindersEnabled: conf?.isRemindersEnabled !== undefined ? !!conf.isRemindersEnabled : true,
    isEventsEnabled: conf?.isEventsEnabled !== undefined ? !!conf.isEventsEnabled : true,
    isEventFriendBadgesEnabled:
      conf?.isEventFriendBadgesEnabled !== undefined ? !!conf.isEventFriendBadgesEnabled : true,
    isEventSelfIconEnabled: conf?.isEventSelfIconEnabled !== undefined ? !!conf.isEventSelfIconEnabled : true,
    eventTimelineVisibleDays: normalizeTimelineVisibleDays(conf?.eventTimelineVisibleDays),
    isNavGesturesEnabled: conf.isNavGesturesEnabled === undefined ? false : !!conf.isNavGesturesEnabled,
    isShowingReadOnLists: conf.isShowingReadOnLists === undefined ? true : !!conf.isShowingReadOnLists,
    isSwipeablePostHeader: conf.isSwipeablePostHeader === undefined ? true : !!conf.isSwipeablePostHeader,
    isLocalLastReadEnabled: conf.isLocalLastReadEnabled === undefined ? true : !!conf.isLocalLastReadEnabled,
    isTextSelectionEnabled: conf.isTextSelectionEnabled === undefined ? true : !!conf.isTextSelectionEnabled,
    isPostMarkdownEnabled: conf.isPostMarkdownEnabled === undefined ? true : !!conf.isPostMarkdownEnabled,
    isUploadVideoTagEnabled:
      conf.isUploadVideoTagEnabled === undefined ? true : !!conf.isUploadVideoTagEnabled,
    isFingerprintLockEnabled: !!conf.isFingerprintLockEnabled,
    fingerprintLockMinutes: normalizeFingerprintLockMinutes(conf.fingerprintLockMinutes),
    isAppCoverEnabled: !!conf.isAppCoverEnabled,
    isUnreadToggleEnabled: conf.isUnreadToggleEnabled === undefined ? true : !!conf.isUnreadToggleEnabled,
    isBookmarkSectionReadFilterEnabled:
      conf.isBookmarkSectionReadFilterEnabled === undefined ? true : !!conf.isBookmarkSectionReadFilterEnabled,
    imageDownloadMaxKb: normalizeImageDownloadMaxKb(conf.imageDownloadMaxKb),
    imageFileTimeoutMs: normalizeImageFileTimeoutMs(conf.imageFileTimeoutMs),
    imageSizeTimeoutMs: normalizeImageSizeTimeoutMs(conf.imageSizeTimeoutMs),
    isDiscussionCacheEnabled: conf.isDiscussionCacheEnabled !== false,
    discussionCacheLimit: normalizeDiscussionCacheLimit(conf.discussionCacheLimit),
    isFetchProgressEnabled: resolveFetchProgressGlobal(conf) !== 'off',
    fetchProgress: resolveFetchProgressGlobal(conf),
    fetchProgressEnter: normalizeFetchProgressMode(conf.fetchProgressEnter, FETCH_PROGRESS_ENTER_DEFAULT),
    fetchProgressMore: normalizeFetchProgressMode(conf.fetchProgressMore, FETCH_PROGRESS_MORE_DEFAULT),
    fetchProgressLists: normalizeFetchProgressMode(conf.fetchProgressLists, FETCH_PROGRESS_LISTS_DEFAULT),
    settingsSectionsOpen:
      conf.settingsSectionsOpen && typeof conf.settingsSectionsOpen === 'object' ? conf.settingsSectionsOpen : {},
    initialRouteName: conf.initialRouteName === undefined ? 'historyStack' : conf.initialRouteName,
    areBookmarkCategoriesCustomized: typeof conf.areBookmarkCategoriesCustomized === 'boolean'
      ? conf.areBookmarkCategoriesCustomized
      : (Array.isArray(conf.shownCategories) && conf.shownCategories.length > 0),
    shownCategories: Array.isArray(conf.shownCategories) ? conf.shownCategories : [],
    bookmarkSectionFilters: normalizeBookmarkSectionFilters(conf.bookmarkSectionFilters),
    isFCMSubscribed: conf.isFCMSubscribed === undefined ? false : !!conf.isFCMSubscribed,
    isLlmEnabled: conf.isLlmEnabled === undefined ? false : !!conf.isLlmEnabled,
    isLlmUserAvatarsEnabled: conf.isLlmUserAvatarsEnabled === undefined ? true : !!conf.isLlmUserAvatarsEnabled,
    llmProvider: resolvedProvider,
    llmProviderChosen: true,
    openaiBaseUrl: conf.openaiBaseUrl || '',
    llmModels,
    selectedLlmModel:
      resolvedProvider === 'lumo' ? lumoId : conf.selectedLlmModel || '',
    selectedLlmModelName:
      resolvedProvider === 'lumo' ? canonicalLumoModelName(lumoId) : conf.selectedLlmModelName || '',
    llmSystemPrompt: conf.llmSystemPrompt || '',
    theme: conf.theme === undefined ? 'system' : conf.theme,
    themeOptions: { ...defaultThemeOptions, ...conf.themeOptions },
    language: conf.language || 'auto',
  }
}
