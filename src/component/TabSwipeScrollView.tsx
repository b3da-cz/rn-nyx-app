import React, { forwardRef } from 'react'
import { ScrollView, type ScrollViewProps } from 'react-native'
import { useTabSwipeBlocker } from '../lib/TabSwipeContext'

export const TabSwipeScrollView = forwardRef<ScrollView, ScrollViewProps>((props, ref) => {
  const { block, release } = useTabSwipeBlocker()
  return (
    <ScrollView
      ref={ref}
      horizontal
      nestedScrollEnabled
      onTouchStart={block}
      onTouchEnd={release}
      onTouchCancel={release}
      onScrollBeginDrag={block}
      onScrollEndDrag={release}
      onMomentumScrollEnd={release}
      {...props}
    />
  )
})
