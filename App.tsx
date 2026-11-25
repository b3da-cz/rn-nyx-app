/**
 * @format
 * @flow
 */
import React, { useState, useEffect, useLayoutEffect, useRef, useMemo } from 'react'
import type { ReactNode } from 'react'
import { Linking, LogBox, Platform, StatusBar, ToastAndroid, UIManager, useColorScheme } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { NavigationContainer } from '@react-navigation/native'
import { Provider as PaperProvider } from 'react-native-paper'
import { Provider as ReduxProvider } from 'react-redux'
import RNBootSplash from 'react-native-bootsplash'
import { Bugfender } from '@bugfender/rn-bugfender'
import { AppGuard, confirm, LoaderComponent, NestedBackHandler, RatingPromptComponent, ShareTargetDialog, ShareDestination } from './src/component'
import {
  createTheme,
  defaultThemeOptions,
  getInitialShare,
  hydrateLocalLastRead,
  importTheme,
  initialConfig,
  initFCM,
  MainContext,
  MainContextConfig,
  Nyx,
  normalizeBookmarkSectionFilters,
  normalizeDiscussionCacheLimit,
  FETCH_PROGRESS_ENTER_DEFAULT,
  FETCH_PROGRESS_LISTS_DEFAULT,
  FETCH_PROGRESS_MORE_DEFAULT,
  normalizeFetchProgressMode,
  resolveFetchProgressGlobal,
  normalizeFingerprintLockMinutes,
  normalizeImageDownloadMaxKb,
  normalizeImageFileTimeoutMs,
  normalizeImageSizeTimeoutMs,
  setConfiguredImageTimeouts,
  navigationRef,
  normalizeTimelineVisibleDays,
  openLocalTextFile,
  setAppLanguage,
  SharedData,
  canonicalLumoModelId,
  canonicalLumoModelName,
  resolveStoredLlmProvider,
  Storage,
  subscribeShareReceived,
  t,
  ThemeContext,
  wait,
} from './src/lib'
import { Router } from './src/Router'
import { LoginView } from './src/view'
import { useAppDispatch } from './src/store/hooks'
import { createAppStore } from './src/store/store'
import { subscribeUnreadCounts } from './src/store/unreadCounts'


LogBox.ignoreLogs([
  'Animated.event',
  'Animated: `useNativeDriver`',
  'componentWillMount has',
  'Reanimated 2',
  'Require cycle: node_modules/',
  'new NativeEventEmitter',
  "EventEmitter.removeListener('change', ...)",
]) // Ignore log notifications from Swipeable todo

if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true)
  }
}

const AppContent: () => ReactNode = () => {
  const dispatch = useAppDispatch()
  const [nyx, setNyx] = useState(() => new Nyx())
  const [confirmationCode, setConfirmationCode] = useState<string>()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isAppLoaded, setIsAppLoaded] = useState(false)
  const [config, setConfig] = useState<MainContextConfig>(initialConfig)
  const [filters, setFilters] = useState([])
  const [blockedUsers, setBlockedUsers] = useState([])
  const refs = useRef<any>({}).current
  const systemTheme = useColorScheme()
  const themeType = config.theme === 'system' ? systemTheme : config.theme
  const [sharedData, setSharedData] = useState<SharedData | null>(null)
  const [isShareDialogVisible, setIsShareDialogVisible] = useState(false)

  useLayoutEffect(() => {
    const stopUnreadCounts = isAppLoaded && isAuthenticated
      ? subscribeUnreadCounts(nyx.api.onContextUpdate, dispatch)
      : undefined
    const logoutObserver = nyx.api.onLogout.subscribe().then(() => {
      stopUnreadCounts?.()
      setConfirmationCode(undefined)
      setIsAuthenticated(false)
      setNyx(new Nyx())
    })
    return () => {
      logoutObserver.unsubscribe()
      stopUnreadCounts?.()
    }
  }, [dispatch, isAppLoaded, isAuthenticated, nyx])

  useEffect(() => {
    const sub = Linking.addEventListener('url', ({ url }) => handleDeepLink(url))
    return () => {
      sub.remove()
    }
  }, [])

  useEffect(() => {
    if (!isAppLoaded || !isAuthenticated) return
    const takeShare = (data: SharedData | null) => {
      if (!data) {
        return
      }
      if (data.purpose === 'open') {
        if (data.tooBig) {
          ToastAndroid.show(t('file.tooBig'), ToastAndroid.LONG)
          return
        }
        if (data.file?.uri) {
          openLocalTextFile(data.file.uri, data.file.name || 'file.txt')
        }
        return
      }
      if (data.text || data.file) {
        setSharedData(data)
        setIsShareDialogVisible(true)
      }
    }
    let cancelled = false
    const boot = async () => {
      for (let attempt = 0; attempt < 8 && !cancelled; attempt += 1) {
        const data = await getInitialShare()
        if (cancelled) {
          return
        }
        if (data) {
          takeShare(data)
          return
        }
        await new Promise(resolve => setTimeout(resolve, 300))
      }
    }
    boot()
    const unsub = subscribeShareReceived(takeShare)
    return () => {
      cancelled = true
      unsub()
    }
  }, [isAppLoaded, isAuthenticated])

  const handleShareDestination = (dest: ShareDestination, data: SharedData) => {
    setIsShareDialogVisible(false)
    setSharedData(null)
    if (!navigationRef.isReady()) return
    const isGallery = (navigationRef.getCurrentRoute() as any)?.name === 'gallery'
    if (isGallery) {
      navigationRef.goBack()
    }
    const doNavigate = () => {
      if (!navigationRef.isReady()) return
      const sharedAt = Date.now()
      if (dest.type === 'mail') {
        const mailParams = {
          sharedText: data.text,
          sharedFile: data.file,
          sharedAt,
        }
        const currentRoute = (navigationRef.getCurrentRoute() as any)?.name
        if (currentRoute && currentRoute !== 'tabs') {
          ;(navigationRef.current as any)?.navigate('tabs')
        }
        const mailRoute = refs?.tabState?.routes?.find((r: any) => r.name === 'mailStack')
        const targetKey = mailRoute?.key || 'mailStack'
        if (refs?.jumpTo) {
          refs.jumpTo(targetKey)
        }
        if (refs?.tabNav?.navigate) {
          refs.tabNav.navigate('mailStack', { screen: 'mail', params: mailParams })
        } else if (refs?.nav?.navigate) {
          refs.nav.navigate('mailStack', { screen: 'mail', params: mailParams })
        } else {
          ;(navigationRef.current as any)?.navigate('tabs', {
            screen: 'mailStack',
            params: { screen: 'mail', params: mailParams },
          })
        }
        setTimeout(() => {
          refs?.MailView?.handleSharedContent?.(mailParams)
        }, 300)
      } else if (dest.type === 'discussion') {
        ;(navigationRef.current as any)?.navigate('discussion', {
          discussionId: dest.discussionId,
          sharedText: data.text,
          sharedFile: data.file,
          sharedAt,
        })
      }
    }
    if (isGallery) {
      setTimeout(doNavigate, 150)
    } else {
      doNavigate()
    }
  }

  const initNyx = async (username?: string, isAutologin = true, testToken?: string) => {
    if (!username) {
      const auth = await Storage.getAuth()
      if (!auth || (auth && !auth.username)) {
        await Storage.removeAll()
        return
      }
      username = auth.username
    }
    let res: any
    try {
      res = await nyx.init(username, testToken)
    } catch {
      setConfirmationCode(undefined)
      return false
    }
    Bugfender.setDeviceKey('@username', username || '')
    Bugfender.log('INFO', 'App: Nyx initialized')
    if (res?.needsTestToken) {
      setConfirmationCode(undefined)
      return false
    }
    if (res?.isGplayTester) {
      await onLogin()
      return true
    }
    if (isAutologin) {
      setIsAuthenticated(res.isConfirmed)
    } else {
      setConfirmationCode(nyx.api.getAuth().confirmationCode)
    }
    return res.isConfirmed
  }

  const onLogin = async () => {
    const auth = await Storage.getAuth()
    if (auth) {
      auth.isConfirmed = true
      await Storage.setAuth(auth)
      await Storage.setConfig(config)
      await wait(300)
      await initFCM(nyx, config, true, true)
    }
    setIsAuthenticated(true)
  }

  const loadConfig = async () => {
    const stored = await Storage.getConfig()
    let conf = stored || initialConfig
    setAppLanguage(conf.language || 'auto')
    const resolvedProvider = resolveStoredLlmProvider(conf)
    const canonicalModelId =
      resolvedProvider === 'lumo'
        ? canonicalLumoModelId(stored?.llmModels?.lumo?.id || stored?.selectedLlmModel)
        : stored?.selectedLlmModel
    const canonicalModelName =
      resolvedProvider === 'lumo'
        ? canonicalLumoModelName(canonicalModelId)
        : stored?.selectedLlmModelName
    if (
      stored &&
      (stored.llmProvider !== resolvedProvider ||
        !stored.llmProviderChosen ||
        (resolvedProvider === 'lumo' && stored.selectedLlmModel !== canonicalModelId))
    ) {
      const llmModels = stored.llmModels && typeof stored.llmModels === 'object' ? { ...stored.llmModels } : {}
      if (resolvedProvider === 'lumo') {
        llmModels.lumo = { id: canonicalModelId, name: canonicalModelName }
      }
      const nextStored = {
        ...stored,
        llmProvider: resolvedProvider,
        llmProviderChosen: true,
        ...(resolvedProvider === 'lumo'
          ? {
              selectedLlmModel: canonicalModelId,
              selectedLlmModelName: canonicalModelName,
              llmModels,
            }
          : {}),
      }
      await Storage.setConfig(nextStored)
      conf = nextStored
    }
    setConfiguredImageTimeouts(
      normalizeImageFileTimeoutMs(conf.imageFileTimeoutMs),
      normalizeImageSizeTimeoutMs(conf.imageSizeTimeoutMs),
    )
    setConfig({
      isLoaded: true,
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
      shownCategories: conf.shownCategories || [],
      bookmarkSectionFilters: normalizeBookmarkSectionFilters(conf.bookmarkSectionFilters),
      fcmToken: conf.fcmToken,
      isFCMSubscribed: conf.isFCMSubscribed === undefined ? false : !!conf.isFCMSubscribed,
      isLlmEnabled: conf.isLlmEnabled === undefined ? false : !!conf.isLlmEnabled,
      isLlmUserAvatarsEnabled: conf.isLlmUserAvatarsEnabled === undefined ? true : !!conf.isLlmUserAvatarsEnabled,
      llmProvider: resolvedProvider,
      llmProviderChosen: true,
      openRouterApiKey: conf.openRouterApiKey || '',
      openaiApiKey: conf.openaiApiKey || '',
      openaiBaseUrl: conf.openaiBaseUrl || '',
      llmModels: conf.llmModels && typeof conf.llmModels === 'object' ? conf.llmModels : {},
      selectedLlmModel:
        resolvedProvider === 'lumo' ? canonicalLumoModelId(conf.selectedLlmModel) : conf.selectedLlmModel || '',
      selectedLlmModelName:
        resolvedProvider === 'lumo' ? canonicalLumoModelName(conf.selectedLlmModel) : conf.selectedLlmModelName || '',
      llmSystemPrompt: conf.llmSystemPrompt || '',
      theme: conf.theme === undefined ? 'system' : conf.theme,
      themeOptions: conf.themeOptions === undefined ? { ...defaultThemeOptions } : conf.themeOptions,
      language: conf.language || 'auto',
    })
    return conf
  }

  const loadFilters = async () => {
    const f = (await Storage.getFilters()) || []
    setFilters(f)
    return f
  }

  const loadBlockedUsers = async () => {
    const f = (await Storage.getBlockedUsers()) || []
    setBlockedUsers(f)
    return f
  }

  const loadStorage = async ({ getConfig = true, getFilters = true, getBlockedUsers = true }) => {
    await hydrateLocalLastRead().catch(() => {})
    return {
      config: getConfig ? await loadConfig() : config,
      filters: getFilters ? await loadFilters() : filters,
      blockedUsers: getBlockedUsers ? await loadBlockedUsers() : blockedUsers,
    }
  }

  const handleDeepLink = async (url: string) => {
    if (url === 'nnn://setdevfilters' || url === 'nnn://setprodfilters') {
      alert('dev version without blacklist')
    } else if (url.includes('nnn://theme::')) {
      // const themeOptions = JSON.parse(decodeURIComponent(url.split('::')[1]))
      const themeOptions = importTheme(url)
      if (!themeOptions?.primaryColor) {
        return alert('Chyba formátu nastavení')
      }
      const isConfirmed = await confirm('Nastavit vzhled?', JSON.stringify(themeOptions, undefined, 2))
      if (themeOptions?.primaryColor && isConfirmed) {
        const c = (await Storage.getConfig()) || []
        const nextC = { ...c, themeOptions }
        await Storage.setConfig(nextC)
        setConfig(nextC)
        await wait(300)
      }
    }
  }

  const init = async () => {
    await hydrateLocalLastRead().catch(() => {})
    const conf = await loadConfig()
    const isAuth = await initNyx()
    if (isAuth) {
      await initFCM(nyx, conf, isAuth)
    }
    await loadStorage({ getConfig: false })
    setIsAppLoaded(true)
    setTimeout(() => {
      RNBootSplash.hide({ fade: true })
    }, 600)
    const initialUrl = await Linking.getInitialURL()
    if (initialUrl && initialUrl.length > 0) {
      handleDeepLink(initialUrl)
    }
  }

  if (!config.isLoaded) {
    init()
  }

  const theme = useMemo(
    () => createTheme({ ...config.themeOptions, isDarkTheme: themeType === 'dark' }),
    [config.themeOptions, themeType],
  )
  const mainContextValue = useMemo(
    () => ({ config, nyx, filters, blockedUsers, theme, refs }),
    [config, nyx, filters, blockedUsers, theme, refs],
  )
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={['top', 'bottom']}>
        <StatusBar
          backgroundColor={theme.colors.background}
          barStyle={theme.dark ? 'light-content' : 'dark-content'}
        />
        <PaperProvider theme={theme}>
          <ThemeContext.Provider value={theme}>
            {!isAppLoaded && <LoaderComponent theme={theme} />}
            {isAppLoaded && isAuthenticated && (
              <MainContext.Provider value={mainContextValue}>
                <NavigationContainer ref={navigationRef} theme={theme}>
                  <NestedBackHandler navigationRef={navigationRef} />
                  <Router
                    nyx={nyx}
                    refs={refs}
                    theme={theme}
                    onConfigReload={() => loadConfig()}
                    onFiltersReload={() => loadStorage({ getConfig: false })}
                  />
                </NavigationContainer>
                <RatingPromptComponent
                  theme={theme}
                  onSupport={() => {
                    if (navigationRef.isReady()) {
                      ;(navigationRef.current as any)?.navigate('support')
                    }
                  }}
                />
                <ShareTargetDialog
                  visible={isShareDialogVisible}
                  sharedData={sharedData}
                  nyx={nyx}
                  theme={theme}
                  onSelectDestination={handleShareDestination}
                  onDismiss={() => {
                    setIsShareDialogVisible(false)
                    setSharedData(null)
                  }}
                />
              </MainContext.Provider>
            )}
            {isAppLoaded && !isAuthenticated && (
              <LoginView
                theme={theme}
                confirmationCode={confirmationCode}
                onUsername={(username, testToken) => initNyx(username, false, testToken)}
                onLogin={() => onLogin()}
              />
            )}
            <AppGuard
              ready={config.isLoaded}
              enabled={!!config.isFingerprintLockEnabled}
              minutes={config.fingerprintLockMinutes}
              cover={!!config.isAppCoverEnabled}
              theme={theme}
            />
          </ThemeContext.Provider>
        </PaperProvider>
      </SafeAreaView>
    </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

const store = createAppStore()

export default function App() {
  return (
    <ReduxProvider store={store}>
      <AppContent />
    </ReduxProvider>
  )
}
