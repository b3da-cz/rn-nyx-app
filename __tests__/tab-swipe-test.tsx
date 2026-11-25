import React, { act } from 'react'
import { View, TouchableOpacity } from 'react-native'
import renderer, { type ReactTestRenderer } from 'react-test-renderer'
import { TabSwipeContext, useTabSwipeBlocker } from '../src/lib/TabSwipeContext'
import { useTabSwipe } from '../src/routes/useTabSwipe'

function Gesture({ name }: { name: string }) {
  const { block, release } = useTabSwipeBlocker()
  return (
    <>
      <TouchableOpacity testID={`${name}-start`} onPress={block} />
      <TouchableOpacity testID={`${name}-finish`} onPress={release} />
    </>
  )
}

function Tabs({ showFirst = true }: { showFirst?: boolean }) {
  const { setBlocked, swipeBlocked, tabScreenListeners } = useTabSwipe()
  return (
    <TabSwipeContext.Provider value={setBlocked}>
      <View testID={swipeBlocked ? 'blocked' : 'enabled'} />
      {showFirst && <Gesture name="first" />}
      <Gesture name="second" />
      <TouchableOpacity testID="blur" onPress={tabScreenListeners.blur} />
    </TabSwipeContext.Provider>
  )
}

it('keeps swipe blocked until every gesture releases it or the tab loses focus', async () => {
  let tree!: ReactTestRenderer
  await act(async () => { tree = renderer.create(<Tabs />) })
  const press = (testID: string) => act(async () => {
    tree.root.findByProps({ testID }).props.onPress()
  })
  try {
    await press('first-start')
    await press('second-start')
    await press('first-finish')
    expect(tree.root.findByProps({ testID: 'blocked' })).toBeDefined()
    await press('second-finish')
    expect(tree.root.findByProps({ testID: 'enabled' })).toBeDefined()

    await press('first-start')
    await act(async () => { tree.update(<Tabs showFirst={false} />) })
    expect(tree.root.findByProps({ testID: 'enabled' })).toBeDefined()

    await press('second-start')
    await press('blur')
    expect(tree.root.findByProps({ testID: 'enabled' })).toBeDefined()
  } finally {
    await act(async () => tree.unmount())
  }
})
