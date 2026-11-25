import React, { useContext } from 'react'
import { FlatList, View } from 'react-native'
import { FetchProgressComponent, PostComponent, RatingFilterBarComponent } from '../component'
import { MainContext } from '../lib/MainContext'
import { galleryImagesFromPosts, toGalleryImages } from '../lib/Util'
import { resolveFetchProgressMode } from '../lib/fetchProgress'
import { exclusiveLastPostsFilter } from '../lib/lastPosts'
import { useListFocus } from '../discussions/useListFocus'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { loadLastPosts } from '../store/postListActions'
import { revealPostListImage } from '../store/postListImages'
import { selectLastPostsFilter, selectPostList } from '../store/postLists'
import { selectSettings } from '../store/settings'

type Props = {
  navigation: any
  onImages: (images: any[], imgIndex: number, onViewImage: (image: unknown) => void) => void
}

export function LastPostsView({ navigation, onImages }: Props) {
  const dispatch = useAppDispatch()
  const { nyx, theme } = useContext(MainContext)
  const filter = useAppSelector(selectLastPostsFilter)
  const result = useAppSelector(state => selectPostList(state, 'lastPosts'))
  const progressMode = useAppSelector(state => resolveFetchProgressMode(selectSettings(state), 'lists'))
  const fontSize = theme?.metrics?.fontSizes?.p
  const refresh = (force: boolean) => { if (nyx) void dispatch(loadLastPosts(nyx, fontSize, force)) }
  useListFocus(navigation, refresh)

  if (!theme?.colors || !nyx) return null
  const showImages = (image: any) => {
    const reveal = (next: unknown) => { void dispatch(revealPostListImage(nyx, 'lastPosts', result.id, next, fontSize)) }
    reveal(image)
    const { images, imgIndex } = toGalleryImages(image, galleryImagesFromPosts(result.posts))
    onImages(images, imgIndex, reveal)
  }
  const openPost = (discussionId: number, postId?: number) => navigation.push('discussion', { discussionId, postId })
  const listEmpty = !result.posts.length
  const showProgress = progressMode !== 'off' && result.isFetching
  const loadActive = showProgress && result.progress.steps.length > 0
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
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
        style={{ flex: 1, backgroundColor: theme.colors.background }}
        contentContainerStyle={listEmpty ? { flexGrow: 1 } : undefined}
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
