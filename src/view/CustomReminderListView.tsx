import React, { useContext } from 'react'
import { FlatList, View } from 'react-native'
import { Text } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import { DoubleTapDeleteButton, PostComponent, StackHeaderComponent } from '../component'
import { deleteCustomReminderList, removePostFromCustomList } from '../lib/customReminders'
import { MainContext } from '../lib/MainContext'
import { galleryImagesFromPosts, toGalleryImages } from '../lib/Util'
import { revealFeedImage } from '../feeds/feedImages'
import { selectCustomLists } from '../store/feeds'
import { useAppDispatch, useAppSelector } from '../store/hooks'

export function CustomReminderListView({ navigation, route }: { navigation: any; route: any }) {
  const { theme, nyx } = useContext(MainContext)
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
    const reveal = (next: unknown) => dispatch(revealFeedImage(nyx, { listId }, next, theme?.metrics?.fontSizes?.p))
    void reveal(image)
    const { images, imgIndex } = toGalleryImages(image, galleryImagesFromPosts(list?.posts || []))
    navigation.navigate('gallery', { images, imgIndex, onViewImage: reveal })
  }
  const colors = theme?.colors || ({} as any)
  const fontSizes = theme?.metrics?.fontSizes || { h3: 16, p: 14, small: 12 }
  const title = list?.name || route?.params?.listName || 'Seznam'
  const posts = list?.posts || []

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StackHeaderComponent
        navigation={navigation}
        options={{ title }}
        back={{ title: '' }}
        theme={theme}
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ color: colors.faded || '#888', fontSize: fontSizes.small, marginRight: 4 }}>
              {posts.length} {posts.length === 1 ? 'příspěvek' : posts.length >= 2 && posts.length <= 4 ? 'příspěvky' : 'příspěvků'}
            </Text>
            <DoubleTapDeleteButton
              flat
              iconSize={18}
              iconColor={colors.disabled || '#888'}
              onDelete={() => deleteList()}
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
            />
          </View>
        }
      />
      <FlatList
        data={posts}
        keyExtractor={item => String(item.id)}
        extraData={theme}
        initialNumToRender={20}
        style={{ flex: 1 }}
        contentContainerStyle={posts.length === 0 ? { flexGrow: 1 } : undefined}
        ListEmptyComponent={
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: 24,
            }}>
            <Icon name="bookmark" size={48} color={colors.secondary || '#4dabf7'} style={{ marginBottom: 12 }} />
            <Text
              style={{
                color: colors.text,
                fontSize: fontSizes.h3,
                fontWeight: '700',
                textAlign: 'center',
                marginBottom: 6,
              }}>
              Tento seznam je zatím prázdný
            </Text>
            <Text
              style={{
                color: colors.faded || '#888',
                fontSize: fontSizes.p,
                textAlign: 'center',
              }}>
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
