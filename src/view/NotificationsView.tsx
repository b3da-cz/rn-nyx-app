import React from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import { TouchableRipple } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import { FetchProgressComponent, PostComponent, RatingDetailComponent } from '../component'
import { notificationPosts } from '../lib/Parser'
import { resolveFetchProgressMode } from '../lib/fetchProgress'
import { galleryImagesFromPosts, toGalleryImages } from '../lib/Util'
import { useListFocus } from '../discussions/useListFocus'
import { showGallery } from '../routes/showGallery'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectFeed } from '../store/feeds'
import { loadNotifications } from '../store/notificationActions'
import { selectSettings } from '../store/settings'
import { useSessionClient } from '../lib/SessionClientContext'
import { useTheme } from '../lib/Theme'
import { listScreenStyles } from './listScreenStyles'

export function NotificationsView({ navigation }: { navigation: any }) {
  const dispatch = useAppDispatch()
  const nyx = useSessionClient()
  const theme = useTheme()
  const feed = useAppSelector(state => selectFeed(state, 'notifications'))
  const progressMode = useAppSelector(state => resolveFetchProgressMode(selectSettings(state), 'lists'))
  const fontSize = theme?.metrics?.fontSizes?.p
  const refresh = (force: boolean) => { if (nyx) void dispatch(loadNotifications(nyx, fontSize, force)) }
  useListFocus(navigation, refresh)
  if (!nyx || !theme?.colors) return null

  const listEmpty = !feed.items.length
  const listStyle = [listScreenStyles.fill, { backgroundColor: theme.colors.background }]
  const showProgress = progressMode !== 'off' && feed.fetching
  const loadActive = showProgress && feed.progress.steps.length > 0
  const showPost = (discussionId: number, postId: number) => navigation.push('discussion', { discussionId, postId })
  const showImages = (image: any) => {
    const { images, imgIndex } = toGalleryImages(image, galleryImagesFromPosts(notificationPosts(feed.items)))
    showGallery(dispatch, navigation, { images, imgIndex, source: { type: 'feeds', keys: ['notifications'], fontSize } }, image)
  }

  const renderItem = (item: any) => {
    const { replies, thumbs_up } = item.details || {}
    const {
      colors,
      metrics: { blocks },
    } = theme
    return (
      <View
        key={`${item.data.id}_container`}
        style={{
          borderBottomWidth: blocks.medium,
          borderColor: colors.background,
        }}
      >
        <PostComponent
          key={item.data.id}
          post={item.data}
          nyx={nyx}
          isHeaderInteractive={false}
          isHeaderPressable={true}
          onHeaderPress={(discussionId, postId) => showPost(discussionId, postId)}
          onDiscussionDetailShow={(discussionId, postId) => showPost(discussionId, postId)}
          onImage={image => showImages(image)}
        />
        {thumbs_up?.length > 0 && (
          <RatingDetailComponent
            postKey={item.data.id}
            ratings={thumbs_up}
            ratingWidth={(blocks.large * 3) / 1.25}
            ratingHeight={blocks.large * 3}
            isPositive={true}
          />
        )}
        {replies && replies.length > 0 && replies.map(r => renderReply(r))}
      </View>
    )
  }

  const renderReply = (post: any) => {
    const {
      colors,
      metrics: { fontSizes },
    } = theme
    return (
      <View style={styles.replyRow} key={`${post.id}${post.discussionId}`}>
        <TouchableRipple
          key={post.id}
          disabled={false}
          onPress={() => showPost(post.discussion_id, post.id)}
          rippleColor={colors.ripple}
          style={[styles.replyLink, { backgroundColor: colors.background }]}
        >
          <Icon name={'corner-down-right'} size={fontSizes.h2} color={colors.disabled} />
        </TouchableRipple>
        <View style={styles.replyPost}>
          <PostComponent
            key={post.id}
            post={post}
            nyx={nyx}
            isHeaderInteractive={false}
            isHeaderPressable={true}
            onHeaderPress={(discussionId, postId) => showPost(discussionId, postId)}
            onDiscussionDetailShow={(discussionId, postId) => showPost(discussionId, postId)}
            onImage={image => showImages(image)}
          />
        </View>
      </View>
    )
  }

  return (
    <View style={listStyle}>
      {loadActive && !listEmpty && (
        <FetchProgressComponent
          progress={feed.progress}
          fill={false}
          detailed={progressMode === 'detailed'}
        />
      )}
      <FlatList
        style={listStyle}
        data={feed.items}
        extraData={`${theme?.dark}|${feed.items.length}|${feed.fetching}`}
        keyExtractor={item => `${item.data.id}`}
        refreshing={feed.fetching && !showProgress}
        onRefresh={() => refresh(true)}
        contentContainerStyle={listEmpty ? listScreenStyles.emptyContent : undefined}
        ListEmptyComponent={
          showProgress ? (
            <FetchProgressComponent progress={feed.progress} fill detailed={progressMode === 'detailed'} />
          ) : null
        }
        renderItem={({ item }) => renderItem(item)}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  replyRow: { flexDirection: 'row' },
  replyLink: { flex: 1, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  replyPost: { flex: 5 },
})
