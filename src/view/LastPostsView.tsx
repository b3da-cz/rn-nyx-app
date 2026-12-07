import React from 'react'
import { FlatList, View } from 'react-native'
import { FetchProgressComponent, PostComponent, RatingFilterBarComponent } from '../component'
import { galleryImagesFromPosts, toGalleryImages } from '../lib/Util'
import { resolveFetchProgressMode } from '../lib/fetchProgress'
import { exclusiveLastPostsFilter } from '../lib/lastPosts'
import { useListFocus } from '../discussions/useListFocus'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { loadLastPosts } from '../store/postListActions'
import { showGallery } from '../routes/showGallery'
import { selectLastPostsFilter, selectPostList } from '../store/postLists'
import { selectSettings } from '../store/settings'
import { useSessionClient } from '../lib/SessionClientContext'
import { useTheme } from '../lib/Theme'
import { listScreenStyles } from './listScreenStyles'

type Props = {
  navigation: any
}

export function LastPostsView({ navigation }: Props) {
  const dispatch = useAppDispatch()
  const nyx = useSessionClient()
  const theme = useTheme()
  const filter = useAppSelector(selectLastPostsFilter)
  const result = useAppSelector(state => selectPostList(state, 'lastPosts'))
  const progressMode = useAppSelector(state => resolveFetchProgressMode(selectSettings(state), 'lists'))
  const fontSize = theme?.metrics?.fontSizes?.p
  const refresh = (force: boolean) => { if (nyx) void dispatch(loadLastPosts(nyx, fontSize, force)) }
  useListFocus(navigation, refresh)

  if (!theme?.colors || !nyx) return null
  const showImages = (image: any) => {
    const { images, imgIndex } = toGalleryImages(image, galleryImagesFromPosts(result.posts))
    showGallery(dispatch, navigation, { images, imgIndex, source: { type: 'postList', kind: 'lastPosts', id: result.id, fontSize } }, image)
  }
  const openPost = (discussionId: number, postId?: number) => navigation.push('discussion', { discussionId, postId })
  const listEmpty = !result.posts.length
  const showProgress = progressMode !== 'off' && result.isFetching
  const loadActive = showProgress && result.progress.steps.length > 0
  const listStyle = [listScreenStyles.fill, { backgroundColor: theme.colors.background }]
  return (
    <View style={listStyle}>
      <RatingFilterBarComponent
        filter={filter}
        onFilter={(minRating, isRatedByFriends, isRatedByMe) => {
          void dispatch(loadLastPosts(nyx, fontSize, true, exclusiveLastPostsFilter(minRating, isRatedByFriends, isRatedByMe)))
        }}
      />
      {loadActive && !listEmpty && (
        <FetchProgressComponent progress={result.progress} fill={false} detailed={progressMode === 'detailed'} />
      )}
      <FlatList
        data={result.posts}
        extraData={theme}
        keyExtractor={item => `${item.uuid}`}
        refreshing={result.isFetching && !showProgress}
        onRefresh={() => refresh(true)}
        style={listStyle}
        contentContainerStyle={listEmpty ? listScreenStyles.emptyContent : undefined}
        ListEmptyComponent={
          showProgress ? (
            <FetchProgressComponent progress={result.progress} fill detailed={progressMode === 'detailed'} />
          ) : null
        }
        renderItem={({ item }) => (
          <PostComponent
            post={item}
            nyx={nyx}
            isHeaderInteractive={false}
            isHeaderPressable
            onHeaderPress={openPost}
            onDiscussionDetailShow={openPost}
            onImage={showImages}
            onDelete={() => null}
          />
        )}
      />
    </View>
  )
}
