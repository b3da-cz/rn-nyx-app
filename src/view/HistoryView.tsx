import React from 'react'
import { ScrollView, RefreshControl, View } from 'react-native'
import { DiscussionRowComponent } from '../component'
import { ReadFilterButton } from '../discussions/ReadFilterButton'
import { selectVisibleHistory } from '../discussions/listSelectors'
import { useDiscussionList } from '../discussions/useDiscussionList'
import { useAppSelector } from '../store/hooks'
import { listScreenStyles } from './listScreenStyles'

export function HistoryView({ navigation }: { navigation: any }) {
  const { theme, list, refresh, showDiscussion } = useDiscussionList('history', navigation)
  const rows = useAppSelector(selectVisibleHistory)
  if (!theme?.colors) return null
  return (
    <View style={[listScreenStyles.fill, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => refresh(true)} />}>
        {rows.map(discussion => (
          <DiscussionRowComponent
            key={discussion.discussion_id}
            discussion={discussion}
            onPress={showDiscussion}
            onLongPress={console.log}
          />
        ))}
      </ScrollView>
      <ReadFilterButton theme={theme} />
    </View>
  )
}
