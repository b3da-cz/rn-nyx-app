import React, { act } from 'react'
import { StyleSheet, View } from 'react-native'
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
  ImageComponent: () => null,
  PostHeaderComponent: () => null,
  PostHeaderSwipeableComponent: () => null,
}))
jest.mock('../src/lib', () => ({
  TOKEN: { IMG: '###I#' },
  isPlaceholderImageSize: () => false,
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

it('lets a portrait image determine the post height even when the estimate is twice as large', async () => {
  const store = createAppStore()
  const theme = createTheme(defaultThemeOptions)
  const onPostHeight = jest.fn()
  const image = { id: 'screenshot', src: 'https://example.com/screenshot.png', width: 1080, height: 2400 }
  const post = { id: 2, parsed: { height: 1560, images: [image], contentParts: ['###I#screenshot'] } }
  let tree: ReactTestRenderer | undefined
  try {
    await act(async () => {
      tree = renderer.create(
        <Provider store={store}>
          <ThemeContext.Provider value={theme}>
            <PostComponent
              post={post}
              nyx={{} as Nyx}
              onImage={() => {}}
              onDiscussionDetailShow={() => {}}
              onPostHeight={onPostHeight}
            />
          </ThemeContext.Provider>
        </Provider>,
      )
    })
    expect(tree!.root.findAllByType(headers.ImageComponent)).toHaveLength(1)
    const row = tree!.root.findAllByType(View).find(view => view.props.onLayout)!
    expect(StyleSheet.flatten(row.props.style).minHeight).toBeUndefined()
    row.props.onLayout({ nativeEvent: { layout: { height: 780 } } })
    expect(onPostHeight).toHaveBeenCalledWith(post.id, 780)
  } finally {
    await act(async () => tree?.unmount())
  }
})
