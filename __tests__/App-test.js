import React, { act } from 'react'
import RNBootSplash from 'react-native-bootsplash'
import renderer from 'react-test-renderer'
import App from '../App'

jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: require('react-native').View,
}))
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: require('react-native').View,
  SafeAreaView: require('react-native').View,
}))
jest.mock('@react-navigation/native', () => ({
  NavigationContainer: require('react-native').View,
  createNavigationContainerRef: () => ({ current: null }),
}))
jest.mock('react-native-paper', () => ({ Provider: require('react-native').View }))
jest.mock('react-native-bootsplash', () => ({ hide: jest.fn() }))
jest.mock('@bugfender/rn-bugfender', () => ({ Bugfender: { log: jest.fn(), setDeviceKey: jest.fn() } }))
jest.mock('@react-native-firebase/messaging', () => jest.fn())
jest.mock('react-native-device-info', () => require('react-native-device-info/jest/react-native-device-info-mock'))
jest.mock('react-native-notification-banner', () => ({}))
jest.mock('react-native-text-size', () => ({}))
jest.mock('react-native-blob-util', () => ({}))
jest.mock('react-native-share', () => ({}))
jest.mock('react-native-iap', () => ({}))
jest.mock('react-native-document-picker', () => ({}))
jest.mock('@bam.tech/react-native-image-resizer', () => ({}))
jest.mock('react-native-vector-icons/Feather', () => () => null)
jest.mock('../src/Router', () => ({ Router: () => null }))
jest.mock('../src/component', () => ({
  AppGuard: () => null,
  LoaderComponent: () => null,
  NestedBackHandler: () => null,
  RatingPromptComponent: () => null,
  ShareTargetDialog: () => null,
}))
jest.mock('../src/view', () => ({
  LoginView: () => {
    const { createElement } = require('react')
    const { View } = require('react-native')
    return createElement(View, { testID: 'login' })
  },
}))

it('opens the login screen after bootstrapping without a saved session', async () => {
  jest.useFakeTimers()
  let app

  try {
    await act(async () => {
      app = renderer.create(<App />)
    })

    expect(app.root.findByProps({ testID: 'login' })).toBeDefined()

    await act(async () => {
      await jest.advanceTimersByTimeAsync(600)
    })
    expect(RNBootSplash.hide).toHaveBeenCalledWith({ fade: true })
  } finally {
    await act(async () => app?.unmount())
    jest.useRealTimers()
  }
})
