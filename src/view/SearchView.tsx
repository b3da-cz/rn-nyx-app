import React, { useMemo } from 'react'
import { SectionList, View } from 'react-native'
import { DiscussionRowComponent, FetchProgressComponent, PostComponent, SearchFieldComponent, SectionHeaderComponent, UserRowComponent } from '../component'
import { galleryImagesFromPosts, toGalleryImages } from '../lib/Util'
import { resolveFetchProgressMode } from '../lib/fetchProgress'
import { t } from '../lib/Strings'
import type { SearchSection } from '../lib/search'
import { kindLabel, SearchKindSwitch } from '../discussions/SearchKindSwitch'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { searchPosts } from '../store/postListActions'
import { showGallery } from '../routes/showGallery'
import { selectPostList, selectSearchQuery } from '../store/postLists'
import { selectSettings } from '../store/settings'
import { useSessionClient } from '../lib/SessionClientContext'
import { useTheme } from '../lib/Theme'
import { listScreenStyles } from './listScreenStyles'

type Props = {
  onNavigation: (target: { discussionId: number; postId?: number }) => void
  onUserSelected: (username: string) => void
  navigation: Parameters<typeof showGallery>[1]
}

export function SearchView({ onNavigation, onUserSelected, navigation }: Props) {
  const dispatch = useAppDispatch()
  const nyx = useSessionClient()
  const theme = useTheme()
  const query = useAppSelector(selectSearchQuery)
  const result = useAppSelector(state => selectPostList(state, 'search'))
  const progressMode = useAppSelector(state => resolveFetchProgressMode(selectSettings(state), 'lists'))
  const sections = useMemo<SearchSection[]>(() => {
    if (query.kind !== 'posts') return result.sections
    return result.posts.length ? [{ key: 'posts', data: result.posts }] : []
  }, [query.kind, result.sections, result.posts])

  if (!theme?.colors || !nyx) return null
  const fontSize = theme.metrics.fontSizes.p
  const search = (next?: Partial<typeof query>, older = false) => { void dispatch(searchPosts(nyx, fontSize, next, older)) }
  const showImages = (image: any) => {
    const { images, imgIndex } = toGalleryImages(image, galleryImagesFromPosts(result.posts))
    showGallery(dispatch, navigation, { images, imgIndex, source: { type: 'postList', kind: 'search', id: result.id, fontSize } }, image)
  }
  const listEmpty = !sections.some(section => section.data.length)
  const showProgress = progressMode !== 'off' && result.isFetching
  const loadActive = showProgress && result.progress.steps.length > 0
  return (
    <View style={[listScreenStyles.fill, { backgroundColor: theme.colors.background }]}>
      <SearchFieldComponent
        placeholder={`${t('search.do')} ..`}
        onChangeText={searchPhrase => search({ phrase: searchPhrase })}
        value={`${query.phrase}`}
      />
      <SearchKindSwitch kind={query.kind} theme={theme} onChange={kind => search({ kind })} />
      {loadActive && !listEmpty && (
        <FetchProgressComponent
          progress={result.progress}
          fill={false}
          detailed={progressMode === 'detailed'}
        />
      )}
      <SectionList
        sections={sections}
        stickySectionHeadersEnabled={query.kind === 'all'}
        initialNumToRender={30}
        keyExtractor={item => `${item.id || item.username}`}
        style={[listScreenStyles.fill, { marginTop: theme.metrics.blocks.small }]}
        refreshing={result.isFetching && !showProgress}
        onRefresh={() => search()}
        contentContainerStyle={listEmpty ? listScreenStyles.emptyContent : undefined}
        ListEmptyComponent={
          showProgress ? (
            <FetchProgressComponent progress={result.progress} fill detailed={progressMode === 'detailed'} />
          ) : null
        }
        onEndReached={() => search(undefined, true)}
        onEndReachedThreshold={0.4}
        renderSectionHeader={({ section }) =>
          query.kind === 'all' ? <SectionHeaderComponent title={kindLabel(section.key)} /> : null
        }
        renderItem={({ item, section }) => {
          if (section.key === 'users') {
            return (
              <UserRowComponent
                key={item.username}
                user={item}
                onPress={() => onUserSelected(item.username)}
              />
            )
          }
          if (section.key === 'posts') {
            const openPost = () => onNavigation({ discussionId: item.discussion_id, postId: item.id })
            return (
              <PostComponent
                key={item.id}
                post={item}
                nyx={nyx}
                headerSwipeable
                isHeaderInteractive
                isHeaderPressable
                onHeaderPress={openPost}
                onBodyPress={openPost}
                onDiscussionDetailShow={(discussionId, postId) =>
                  onNavigation({ discussionId, postId })
                }
                onImage={showImages}
                onDelete={() => null}
                searchQuery={query.phrase}
              />
            )
          }
          return (
            <DiscussionRowComponent
              key={item.id}
              discussion={item}
              isAccented={true}
              onPress={discussionId => onNavigation({ discussionId })}
            />
          )
        }}
      />
    </View>
  )
}
