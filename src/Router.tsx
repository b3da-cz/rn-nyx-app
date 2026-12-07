import { navigateToFeed } from './feeds/navigateToFeed'
import { usePaperRipple } from './component/ripple/usePaperRippleTheme'
import { withAlpha } from './lib/Palette'
import { useAppDispatch, useAppSelector } from './store/hooks'
import { selectSettings } from './store/settings'
import { useSessionClient } from './lib/SessionClientContext'
import { TabSwipeContext } from './lib/TabSwipeContext'
import { pushRootScreen } from './lib/navigationRef'
import { openMailInbox } from './store/mailActions'
import { loadNotifications } from './store/notificationActions'
import { useTabSwipe } from './routes/useTabSwipe'
import { Gallery } from './routes/Gallery'
/**
 * @format
 * @flow
 */
import React, { useEffect, useRef } from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createMaterialTopTabNavigator, MaterialTopTabBar } from '@react-navigation/material-top-tabs'
import { RNNotificationBanner } from 'react-native-notification-banner'
import Icon from 'react-native-vector-icons/Feather'
import { ExpandableTabBar, NotificationIconComponent, StackHeaderComponent } from './component'
import {
  discussionScreenOptions,
  LlmQueue,
  purgeExpiredLlmHistory,
  navigationRef,
  NavOptions,
  rgbToHex,
  showNotificationBanner,
  subscribeFCM,
  NOTEPAD_CREATE_URL,
  t,
  useTheme,
  wait,
} from './lib'
import {
  BookmarksStackContainer,
  Discussion,
  EventsStackContainer,
  HistoryStackContainer,
  LastPostsStackContainer,
  LlmAssistant,
  LlmLibrary,
  MailStackContainer,
  NotificationsStackContainer,
  RemindersStackContainer,
  SearchStackContainer,
} from './routes'
import {
  AboutView,
  FileView,
  NotepadEditView,
  NotepadEntryView,
  NotepadView,
  ProfileView,
  SettingsView,
  SupportView,
  ThemeView,
} from './view'

const FileScreen = ({ route }) => (
  <FileView path={route?.params?.path || ''} name={route?.params?.name || ''} external={!!route?.params?.external} />
)

// Screen components have to stay the same function across renders. An inline
// component is a new type every time, so React Navigation remounts the screen
// on each settings save: the view blanks and the scroll offset is lost.
const RootStack = createNativeStackNavigator()
const Tab = createMaterialTopTabNavigator()

const TabContainer = () => {
  const config = useAppSelector(selectSettings)
  const theme = useTheme()
  const ripple = usePaperRipple()
  const tabRipple = ripple?.animation
    ? { borderless: true, appAnimation: ripple.animation }
    : undefined
  const { setBlocked, swipeBlocked, tabScreenListeners } = useTabSwipe()

  const getTabIconColor = isFocused => (isFocused ? theme.colors.text : theme.colors.disabled)
  const renderTabBar = props => config.isNavbarExpandEnabled
    ? <ExpandableTabBar {...props} config={config} theme={theme} />
    : <MaterialTopTabBar {...props} />
  return (
    <TabSwipeContext.Provider value={setBlocked}>
      <Tab.Navigator
        initialRouteName={config.initialRouteName}
        tabBarPosition={config.isBottomTabs ? 'bottom' : 'top'}
        backBehavior="history"
        tabBar={renderTabBar}
        screenListeners={tabScreenListeners}
        overScrollMode="never"
        screenOptions={{
          lazy: true,
          swipeEnabled: config.isNavGesturesEnabled && !swipeBlocked,
          ...NavOptions.tabBarOptions(theme),
          tabBarPressColor: ripple?.opacity == null ? theme.colors.ripple : withAlpha(theme.colors.ripple, ripple.opacity),
          tabBarAndroidRipple: tabRipple,
        }}>
        {config.isHistoryEnabled && (
          <Tab.Screen
            name={'historyStack'}
            component={HistoryStackContainer}
            options={{
              title: t('history'),
              tabBarLabel: ({ focused }) => <Icon name="book-open" size={14} color={getTabIconColor(focused)} />,
            }}
          />
        )}
        {config.isBookmarksEnabled && (
          <Tab.Screen
            name={'bookmarksStack'}
            component={BookmarksStackContainer}
            options={{
              title: t('bookmarks'),
              tabBarLabel: ({ focused }) => <Icon name="bookmark" size={14} color={getTabIconColor(focused)} />,
            }}
          />
        )}
        {config.isSearchEnabled && (
          <Tab.Screen
            name={'searchStack'}
            component={SearchStackContainer}
            options={{
              title: t('search.title'),
              tabBarLabel: ({ focused }) => <Icon name="search" size={14} color={getTabIconColor(focused)} />,
            }}
          />
        )}
        {config.isLastEnabled && (
          <Tab.Screen
            name={'lastPostsStack'}
            component={LastPostsStackContainer}
            options={{
              title: t('last'),
              tabBarLabel: ({ focused }) => <Icon name="inbox" size={14} color={getTabIconColor(focused)} />,
            }}
          />
        )}
        {config.isRemindersEnabled && (
          <Tab.Screen
            name={'remindersStack'}
            component={RemindersStackContainer}
            options={{
              title: t('reminders.title'),
              tabBarLabel: ({ focused }) => <Icon name="bell" size={14} color={getTabIconColor(focused)} />,
            }}
          />
        )}
        {config.isEventsEnabled && (
          <Tab.Screen
            name={'eventsStack'}
            component={EventsStackContainer}
            options={{
              title: t('events.title'),
              tabBarLabel: ({ focused }) => <Icon name="calendar" size={14} color={getTabIconColor(focused)} />,
            }}
          />
        )}
        <Tab.Screen
          name={'notificationsStack'}
          component={NotificationsStackContainer}
          options={{
            title: t('notifications'),
            tabBarLabel: ({ focused }) => <NotificationIconComponent color={getTabIconColor(focused)} />,
          }}
        />
        <Tab.Screen
          name={'mailStack'}
          component={MailStackContainer}
          options={{
            title: t('mail'),
            tabBarLabel: ({ focused }) => <NotificationIconComponent color={getTabIconColor(focused)} isMail={true} />,
          }}
        />
        <Tab.Screen
          name={'profile'}
          component={ProfileView}
          options={{
            title: t('profile.tab'),
            tabBarLabel: ({ focused }) => <Icon name={'user'} size={14} color={getTabIconColor(focused)} />,
          }}
        />
      </Tab.Navigator>
    </TabSwipeContext.Provider>
  )
}

export const Router = () => {
  const nyx = useSessionClient()
  const theme = useTheme()
  const themeRef = useRef(theme)
  themeRef.current = theme
  const nyxRef = useRef(nyx)
  nyxRef.current = nyx
  const dispatch = useAppDispatch()

  useEffect(() => {
    purgeExpiredLlmHistory().catch(() => undefined)
    let active = true
    const stopFcm = subscribeFCM(message => {
      nyxRef.current?.api?.getContext()
      switch (message.type) {
        case 'new_mail': {
          const navigateToMail = () => {
            if (!active || !nyxRef.current) return
            void dispatch(openMailInbox(nyxRef.current, themeRef.current.metrics.fontSizes.p))
            navigateToFeed('mailStack')
          }
          if (!message.isForegroundMsg) {
            setTimeout(navigateToMail, 300)
          }
          if (message.isForegroundMsg) {
            showNotificationBanner({
              title: message.title,
              body: message.body?.length > 90 ? `${message.body.substr(0, 90)} ...` : message.body,
              tintColor: rgbToHex(themeRef.current.colors.secondary),
              icon: 'mail',
              onClick: async () => {
                navigateToMail()
                RNNotificationBanner.Dismiss()
              },
            })
          }
          break
        }
        case 'reply': {
          const navigateToNotifications = () => {
            if (!active || !nyxRef.current) return
            void dispatch(loadNotifications(nyxRef.current, themeRef.current.metrics.fontSizes.p, true))
            navigateToFeed('notificationsStack')
          }
          if (!message.isForegroundMsg) setTimeout(navigateToNotifications, 300)
          if (message.isForegroundMsg) {
            showNotificationBanner({
              title: message.title,
              body: message.body?.length > 90 ? `${message.body.substr(0, 90)} ...` : message.body,
              tintColor: rgbToHex(themeRef.current.colors.primary),
              icon: 'corner-down-right',
              onClick: async () => {
                if (!active) return
                navigateToNotifications()
                if (message.discussionId > 0) {
                  await wait()
                  if (active) pushRootScreen('discussion', { discussionId: message.discussionId, postId: message.postId })
                }
                RNNotificationBanner.Dismiss()
              },
            })
          }
          break
        }
      }
    })
    const unsubLlm = LlmQueue.onTaskCompleted(task => {
      showNotificationBanner({
        title: 'LLM Asistent odpověděl',
        body: `${task.discussionTitle || 'Diskuze'}: odpověď je připravena v Knihovně`,
        tintColor: rgbToHex(themeRef.current.colors.primary),
        icon: 'check-circle',
        onClick: async () => {
          if (active && navigationRef.isReady()) {
            navigationRef.navigate('tabs', { screen: 'profile' })
            await wait(100)
            if (active) pushRootScreen('llmLibrary')
          }
          RNNotificationBanner.Dismiss()
        },
      })
    })
    return () => {
      active = false
      stopFcm?.()
      if (unsubLlm) {
        unsubLlm()
      }
    }
  }, [dispatch])

  return (
    <RootStack.Navigator
      initialRouteName={'tabs'}
      screenOptions={{
        ...NavOptions.screenOptions(theme),
        header: props => <StackHeaderComponent {...props} theme={theme} />,
      }}>
      <RootStack.Screen name={'gallery'} component={Gallery} options={{ headerShown: false }} />
      <RootStack.Screen
        name={'file'}
        component={FileScreen}
        options={({ route }) => ({ title: (route.params as { name?: string } | undefined)?.name || '' })}
      />
      <RootStack.Screen name={'notepad'} component={NotepadView} options={{ title: t('notepad.title') }} />
      <RootStack.Screen
        name={'notepadEntry'}
        component={NotepadEntryView}
        options={({ route }) => ({ title: (route.params as { title?: string } | undefined)?.title || t('notepad.title') })}
      />
      <RootStack.Screen
        name={'notepadEdit'}
        component={NotepadEditView}
        options={({ route }) => ({
          title:
            (route.params as { url?: string } | undefined)?.url === NOTEPAD_CREATE_URL
              ? t('notepad.create')
              : t('notepad.edit'),
          gestureEnabled: false,
          fullScreenGestureEnabled: false,
        })}
      />
      <RootStack.Screen
        name={'settings'}
        component={SettingsView}
        options={{ title: t('profile.settings') }}
      />
      <RootStack.Screen
        name={'theme'}
        component={ThemeView}
        options={{ title: t('profile.theme') }}
      />
      <RootStack.Screen
        name={'about'}
        component={AboutView}
        options={{ title: t('profile.about') }}
      />
      <RootStack.Screen
        name={'support'}
        component={SupportView}
        options={{ title: t('profile.support') || 'Podpora vývoje' }}
      />
      <RootStack.Screen
        name={'llmLibrary'}
        component={LlmLibrary}
        options={{ title: t('llm.tabLibrary') || 'Knihovna' }}
      />
      <RootStack.Screen name={'discussion'} component={Discussion} options={discussionScreenOptions} />
      <RootStack.Screen name={'llm'} component={LlmAssistant} options={discussionScreenOptions} />
      <RootStack.Screen name={'tabs'} component={TabContainer} options={{ headerShown: false }} />
    </RootStack.Navigator>
  )
}
