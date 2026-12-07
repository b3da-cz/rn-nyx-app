import React from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import { Text } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import { DoubleTapDeleteButton, PostComponent, StackHeaderComponent } from '../component'
import { deleteCustomReminderList, removePostFromCustomList } from '../lib/customReminders'
import { galleryImagesFromPosts, toGalleryImages } from '../lib/Util'
import { showGallery } from '../routes/showGallery'
import { selectCustomLists } from '../store/feeds'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { useSessionClient } from '../lib/SessionClientContext'
import { useTheme } from '../lib/Theme'
import { listScreenStyles } from './listScreenStyles'
import { reminderEmptyStyles } from './reminderEmptyStyles'

export function CustomReminderListView({ navigation, route }: { navigation: any; route: any }) {
  const nyx = useSessionClient()
  const theme = useTheme()
  const listId = route?.params?.listId
  const list = useAppSelector(state => selectCustomLists(state).find(item => item.id === listId))
  const dispatch = useAppDispatch()
  if (!nyx) return null
  const deleteList = async () => {
    await deleteCustomReminderList(listId)
    navigation.goBack()
  }
  const showPost = (discussionId: number, postId: number) => navigation.push('discussion', { discussionId, postId })
  const showImages = (image: any) => {
    const fontSize = theme?.metrics?.fontSizes?.p
    const { images, imgIndex } = toGalleryImages(image, galleryImagesFromPosts(list?.posts || []))
    showGallery(dispatch, navigation, { images, imgIndex, source: { type: 'customList', listId, fontSize } }, image)
  }
  const colors = theme?.colors || ({} as any)
  const fontSizes = theme?.metrics?.fontSizes || { h3: 16, p: 14, small: 12 }
  const title = list?.name || route?.params?.listName || 'Seznam'
  const posts = list?.posts || []

  return (
    <View style={[listScreenStyles.fill, { backgroundColor: colors.background }]}>
      <StackHeaderComponent
        navigation={navigation}
        options={{ title }}
        back={{ title: '' }}
        theme={theme}
        right={
          <View style={styles.headerActions}>
            <Text style={[styles.postCount, { color: colors.faded || '#888', fontSize: fontSizes.small }]}>
              {posts.length} {posts.length === 1 ? 'příspěvek' : posts.length >= 2 && posts.length <= 4 ? 'příspěvky' : 'příspěvků'}
            </Text>
            <DoubleTapDeleteButton
              flat
              iconSize={18}
              iconColor={colors.disabled || '#888'}
              onDelete={() => deleteList()}
              style={styles.deleteListButton}
            />
          </View>
        }
      />
      <FlatList
        data={posts}
        keyExtractor={item => String(item.id)}
        extraData={theme}
        initialNumToRender={20}
        style={listScreenStyles.fill}
        contentContainerStyle={posts.length === 0 ? listScreenStyles.emptyContent : undefined}
        ListEmptyComponent={
          <View style={reminderEmptyStyles.container}>
            <Icon name="bookmark" size={48} color={colors.secondary || '#4dabf7'} style={reminderEmptyStyles.icon} />
            <Text
              style={[
                reminderEmptyStyles.title,
                reminderEmptyStyles.titleWithDescription,
                { color: colors.text, fontSize: fontSizes.h3 },
              ]}>
              Tento seznam je zatím prázdný
            </Text>
            <Text
              style={[reminderEmptyStyles.description, { color: colors.faded || '#888', fontSize: fontSizes.p }]}>
              Příspěvek sem přidáte kliknutím na zvoneček u libovolného příspěvku a výběrem tohoto seznamu.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <PostComponent
            key={item.id}
            post={item}
            nyx={nyx}
            isHeaderInteractive={true}
            isReply={false}
            isUnread={item.new}
            isHeaderPressable={item.discussion_id > 0}
            mailMode={item.location === 'mail'}
            onHeaderPress={() => (item.discussion_id > 0 ? showPost(item.discussion_id, item.id) : null)}
            onDiscussionDetailShow={(discussionId, postId) => showPost(discussionId, postId)}
            onImage={image => showImages(image)}
            onReminder={post => removePostFromCustomList(listId, post.id)}
          />
        )}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  postCount: { marginRight: 4 },
  deleteListButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
})
