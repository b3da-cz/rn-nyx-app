import React, { act } from 'react'
import { Observable } from 'nyx-api'
import type { Context } from 'nyx-api'
import { Badge } from 'react-native-paper'
import { Provider } from 'react-redux'
import renderer, { type ReactTestRenderer } from 'react-test-renderer'
import { NotificationIconComponent } from '../src/component/NotificationIconComponent'
import { createAppStore } from '../src/store/store'
import { subscribeUnreadCounts } from '../src/store/unreadCounts'

jest.mock('react-native-paper', () => ({ Badge: () => null }))
jest.mock('react-native-vector-icons/Feather', () => () => null)
jest.mock('../src/lib/Theme', () => ({ useTheme: () => ({ colors: { primary: '#000', secondary: '#111' } }) }))

const unreadContext = (mail: number, notifications: number) => ({
  user: { mail_unread: mail, notifications_unread: notifications },
})

it('updates the mail and notification badges and clears them when the session ends', async () => {
  const store = createAppStore()
  const contextUpdates = new Observable<Context>()
  const stop = subscribeUnreadCounts(contextUpdates, store.dispatch)
  let app: ReactTestRenderer | undefined
  const badges = () => app?.root.findAllByType(Badge).map(badge => badge.props.children)

  try {
    await act(async () => {
      app = renderer.create(
        <Provider store={store}>
          <NotificationIconComponent color="#fff" isMail />
          <NotificationIconComponent color="#fff" />
        </Provider>,
      )
    })
    expect(badges()).toEqual([])

    await act(async () => contextUpdates.emit(unreadContext(4, 9)))
    expect(badges()).toEqual([4, 9])

    await act(async () => contextUpdates.emit(unreadContext(4, 0)))
    expect(badges()).toEqual([4])

    await act(async () => stop())
    expect(badges()).toEqual([])
  } finally {
    await act(async () => app?.unmount())
  }
})

it('unsubscribes and ignores late context from the previous Nyx session', () => {
  const store = createAppStore()
  const oldSource = new Observable<Context>()
  const oldSubscribe = jest.spyOn(oldSource, 'subscribe')
  const stopOld = subscribeUnreadCounts(oldSource, store.dispatch)
  const oldObserver = oldSubscribe.mock.results[0].value
  const unsubscribe = jest.spyOn(oldObserver, 'unsubscribe')
  oldSource.emit(unreadContext(4, 9))

  stopOld()
  expect(unsubscribe).toHaveBeenCalledTimes(1)
  expect(store.getState().unreadCounts).toEqual({ mail: 0, notifications: 0 })

  const newSource = new Observable<Context>()
  const stopNew = subscribeUnreadCounts(newSource, store.dispatch)
  newSource.emit(unreadContext(1, 2))
  stopOld()
  oldObserver.emit({ type: 'data', data: unreadContext(4, 9) })
  expect(store.getState().unreadCounts).toEqual({ mail: 1, notifications: 2 })
  stopNew()
})
