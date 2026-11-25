/**
 * @format
 * @flow
 */
import React, { useState, useCallback, useEffect, useLayoutEffect, useRef, useMemo } from 'react'
import type { ReactNode } from 'react'
import { Linking, LogBox, Platform, StatusBar, UIManager, useColorScheme } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { NavigationContainer } from '@react-navigation/native'
import { Provider as PaperProvider } from 'react-native-paper'
import { Provider as ReduxProvider } from 'react-redux'
import RNBootSplash from 'react-native-bootsplash'
import { AppGuard, confirm, LoaderComponent, NestedBackHandler, RatingPromptComponent } from './src/component'
import {
  createTheme,
  importTheme,
  MainContext,
  navigationRef,
  ThemeContext,
} from './src/lib'
import { IncomingShareDialog } from './src/feeds/IncomingShareDialog'
import { Router } from './src/Router'
import { LoginView } from './src/view'
import { useAppDispatch, useAppSelector } from './src/store/hooks'
import { createAppStore } from './src/store/store'
import { selectBlockedUsers, selectFilters, selectSettings } from './src/store/settings'
import { saveSettings } from './src/store/settingsActions'
import { selectIsSignedIn, selectSessionPhase, type SessionRuntime } from './src/store/session'
import { bootstrapSession } from './src/store/sessionActions'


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
  const phase = useAppSelector(selectSessionPhase)
  const isSignedIn = useAppSelector(selectIsSignedIn)
  const isLoading = phase === 'booting' || phase === 'signingOut'
  const nyx = sessionRuntime.client
  const config = useAppSelector(selectSettings)
  const filters = useAppSelector(selectFilters)
  const blockedUsers = useAppSelector(selectBlockedUsers)
  const refs = useRef<any>({}).current
  const systemTheme = useColorScheme()
  const themeType = config.theme === 'system' ? systemTheme : config.theme
  const [navigationReady, setNavigationReady] = useState(false)

  useLayoutEffect(() => {
    if (isSignedIn) return
    setNavigationReady(false)
    Object.keys(refs).forEach(key => delete refs[key])
  }, [isSignedIn, refs])

  const handleDeepLink = useCallback(async (url: string) => {
    if (url === 'nnn://setdevfilters' || url === 'nnn://setprodfilters') {
      alert('dev version without blacklist')
    } else if (url.includes('nnn://theme::')) {
      const themeOptions = importTheme(url)
      if (!themeOptions?.primaryColor) {
        return alert('Chyba formátu nastavení')
      }
      const isConfirmed = await confirm('Nastavit vzhled?', JSON.stringify(themeOptions, undefined, 2))
      if (themeOptions?.primaryColor && isConfirmed) {
        await dispatch(saveSettings({ themeOptions }))
      }
    }
  }, [dispatch])

  useEffect(() => {
    const sub = Linking.addEventListener('url', ({ url }) => handleDeepLink(url))
    return () => {
      sub.remove()
    }
  }, [handleDeepLink])

  const splashDismissed = useRef(false)
  useEffect(() => {
    let active = true
    let splashTimer: ReturnType<typeof setTimeout> | undefined
    void dispatch(bootstrapSession()).then(async () => {
      if (!active || splashDismissed.current) return
      splashTimer = setTimeout(() => {
        splashDismissed.current = true
        void RNBootSplash.hide({ fade: true })
      }, 600)
      const initialUrl = await Linking.getInitialURL().catch(() => null)
      if (active && initialUrl) void handleDeepLink(initialUrl)
    })
    return () => {
      active = false
      if (splashTimer) clearTimeout(splashTimer)
    }
  }, [dispatch, handleDeepLink])

  const theme = useMemo(
    () => createTheme({ ...config.themeOptions, isDarkTheme: themeType === 'dark' }),
    [config.themeOptions, themeType],
  )
  const mainContextValue = useMemo(
    () => ({ config, nyx, filters, blockedUsers, theme, refs, settingsDispatch: dispatch }),
    [config, nyx, filters, blockedUsers, theme, refs, dispatch],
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
            <MainContext.Provider value={mainContextValue}>
              {isLoading && <LoaderComponent theme={theme} />}
              {isSignedIn && nyx && (
                <>
                  <NavigationContainer ref={navigationRef} theme={theme} onReady={() => setNavigationReady(true)}>
                    <NestedBackHandler navigationRef={navigationRef} />
                    <Router
                      nyx={nyx}
                      theme={theme}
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
                  <IncomingShareDialog nyx={nyx} theme={theme} ready={navigationReady} />
                </>
              )}
              {!isLoading && !isSignedIn && <LoginView theme={theme} />}
            </MainContext.Provider>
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

const sessionRuntime: SessionRuntime = {}
const store = createAppStore(sessionRuntime)

export default function App() {
  return (
    <ReduxProvider store={store}>
      <AppContent />
    </ReduxProvider>
  )
}
