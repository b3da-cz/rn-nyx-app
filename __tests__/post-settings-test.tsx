import React, { act } from 'react'
import { Provider } from 'react-redux'
import renderer, { type ReactTestRenderer } from 'react-test-renderer'
import { PostComponent } from '../src/component/PostComponent'
import type { Nyx } from '../src/lib/Nyx'
import { createTheme, defaultThemeOptions, ThemeContext } from '../src/lib/Theme'
import { initialSettings } from '../src/settings/config'
import { configLoaded } from '../src/store/settings'
import { createAppStore } from '../src/store/store'

jest.mock('@react-navigation/native', () => ({}))
jest.mock('react-native-paper', () => ({}))
jest.mock('react-native-vector-icons/Feather', () => () => null)
jest.mock('../src/component/MarkdownViewComponent', () => ({}))
jest.mock('../src/component', () => ({
  PostHeaderComponent: () => null,
  PostHeaderSwipeableComponent: () => null,
}))
jest.mock('../src/lib', () => ({
  useTheme: jest.requireActual('../src/lib/Theme').useTheme,
  isPostInCustomReminders: () => false,
  subscribeCustomReminders: () => () => {},
}))

const headers = jest.requireMock('../src/component')

it('changes the header on an already rendered post when the Redux setting changes', async () => {
  const store = createAppStore()
  const theme = createTheme(defaultThemeOptions)
  let tree: ReactTestRenderer | undefined
  try {
    await act(async () => {
      tree = renderer.create(
        <Provider store={store}>
          <ThemeContext.Provider value={theme}>
            <PostComponent
              post={{ id: 1, parsed: {} }}
              nyx={{} as Nyx}
              isHeaderInteractive
              onImage={() => {}}
              onDiscussionDetailShow={() => {}}
            />
          </ThemeContext.Provider>
        </Provider>,
      )
    })
    expect(tree!.root.findAllByType(headers.PostHeaderSwipeableComponent)).toHaveLength(1)

    await act(async () => {
      store.dispatch(configLoaded({ ...initialSettings, isSwipeablePostHeader: false }))
    })
    expect(tree!.root.findAllByType(headers.PostHeaderComponent)).toHaveLength(1)
    expect(tree!.root.findAllByType(headers.PostHeaderSwipeableComponent)).toHaveLength(0)
  } finally {
    await act(async () => tree?.unmount())
  }
})
