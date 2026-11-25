import { assignShareDestination, claimShare, selectIncomingShare, shareReceived } from '../src/store/incomingShares'
import { sessionPhaseChanged } from '../src/store/session'
import { createAppStore } from '../src/store/store'
import type { SharedData } from '../src/lib/shareReceiver'

jest.mock('@react-navigation/native', () => ({}))

const text = (id: string): SharedData => ({ id, type: 'text', text: 'same text' })

it('deduplicates startup and live deliveries and claims the share once at its destination', () => {
  const store = createAppStore()
  const initial = text('device-intent')
  store.dispatch(shareReceived(initial))
  store.dispatch(shareReceived({ ...initial }))
  expect(selectIncomingShare(store.getState())).toEqual(initial)
  const destination = { type: 'discussion', discussionId: 123 } as const
  expect(store.dispatch(assignShareDestination(initial.id, destination))).toBe(true)
  expect(store.dispatch(assignShareDestination(initial.id, destination))).toBe(false)
  expect(store.dispatch(claimShare(initial.id, { type: 'mail' }))).toBeUndefined()
  expect(store.dispatch(claimShare(initial.id, { ...destination, discussionId: 456 }))).toBeUndefined()
  expect(store.dispatch(claimShare(initial.id, destination))).toEqual(initial)
  expect(store.dispatch(claimShare(initial.id, destination))).toBeUndefined()
  store.dispatch(shareReceived(initial))
  expect(selectIncomingShare(store.getState())).toBeNull()
  store.dispatch(shareReceived(text('new-device-intent')))
  expect(selectIncomingShare(store.getState())?.id).toBe('new-device-intent')
})

it('opens a file once, queues additional shares, and resets the queue on sign-out', () => {
  const store = createAppStore()
  const file = { id: 'open', type: 'file', purpose: 'open', tooBig: true } as const
  store.dispatch(shareReceived(file))
  store.dispatch(shareReceived(text('second')))
  expect(store.dispatch(assignShareDestination(file.id, { type: 'mail' }))).toBe(false)
  expect(store.dispatch(claimShare(file.id, 'open'))).toEqual(file)
  expect(store.dispatch(claimShare(file.id, 'open'))).toBeUndefined()
  expect(selectIncomingShare(store.getState())?.id).toBe('second')
  store.dispatch(sessionPhaseChanged('signingOut'))
  expect(selectIncomingShare(store.getState())).toBeNull()
})

it('takes the original file and caption together into mail', () => {
  const store = createAppStore()
  const file = {
    id: 'attachment',
    type: 'file',
    text: 'caption',
    file: { uri: 'file:///test.jpg', type: 'image/jpeg', name: 'test.jpg', size: 100 },
  } as const
  store.dispatch(shareReceived(file))
  const mail = { type: 'mail' } as const
  expect(store.dispatch(assignShareDestination(file.id, mail))).toBe(true)
  expect(store.dispatch(claimShare(file.id, mail))).toEqual(file)
  expect(store.dispatch(claimShare(file.id, mail))).toBeUndefined()
})
