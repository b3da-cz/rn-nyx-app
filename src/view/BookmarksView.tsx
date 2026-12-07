import React from 'react'
import { LayoutAnimation, SectionList, View } from 'react-native'
import { DiscussionRowComponent, SectionHeaderComponent } from '../component'
import { bookmarkSectionReadFilterIcon } from '../lib/bookmarkSections'
import { LayoutAnimConf } from '../lib'
import { ReadFilterButton } from '../discussions/ReadFilterButton'
import { selectVisibleBookmarkSections } from '../discussions/listSelectors'
import { toggleBookmarkCategory, cycleBookmarkFilter } from '../discussions/listPreferences'
import { useDiscussionList } from '../discussions/useDiscussionList'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { listScreenStyles } from './listScreenStyles'

export function BookmarksView({ navigation }: { navigation: any }) {
  const dispatch = useAppDispatch()
  const { theme, list, config, refresh, showDiscussion } = useDiscussionList('bookmarks', navigation)
  const sections = useAppSelector(selectVisibleBookmarkSections)
  if (!theme?.colors) return null
  return (
    <View style={[listScreenStyles.fill, { backgroundColor: theme.colors.background }]}>
      <SectionList
        sections={sections}
        extraData={theme}
        stickySectionHeadersEnabled
        initialNumToRender={20}
        maxToRenderPerBatch={20}
        windowSize={7}
        keyExtractor={item => `${item.discussion_id}`}
        refreshing={list.refreshing}
        onRefresh={() => refresh(true)}
        renderSectionHeader={({ section: { title, expanded } }) => {
          const mode = config.bookmarkSectionFilters[title]
          const showEye = expanded && config.isBookmarkSectionReadFilterEnabled
          return (
            <SectionHeaderComponent
              title={title}
              icon={showEye ? bookmarkSectionReadFilterIcon(mode) : expanded ? undefined : 'plus'}
              iconFamily={showEye ? 'material-community' : 'feather'}
              iconColor={showEye && mode === 'unread' ? theme.colors.accent : theme.colors.text}
              isPressable
              onPress={() => {
                LayoutAnimation.configureNext(LayoutAnimConf.easeInEaseOut)
                void dispatch(toggleBookmarkCategory(title, sections.map(section => section.title)))
              }}
              onIconPress={showEye ? () => {
                LayoutAnimation.configureNext(LayoutAnimConf.easeInEaseOut)
                void dispatch(cycleBookmarkFilter(title))
              } : undefined}
            />
          )
        }}
        renderItem={({ item }) => (
          <DiscussionRowComponent discussion={item} onPress={showDiscussion} onLongPress={console.log} />
        )}
      />
      <ReadFilterButton theme={theme} />
    </View>
  )
}
