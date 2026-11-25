import { useStore } from 'react-redux'
import { emptyDiscussionPage, selectDiscussionPage } from '../store/discussionPages'
import type { RootState } from '../store/store'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectLocalLastReadPostId } from '../store/localLastRead'
import { claimShare } from '../store/incomingShares'
import React, { useCallback, useRef } from 'react'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { androidStackBottomInset } from '../component'
import { DiscussionView } from '../view'

export const Discussion = ({ navigation, route }) => {
  const viewRef = useRef<DiscussionView>(null)
  const insets = useSafeAreaInsets()
  const bottomInset = Math.max(insets.bottom, androidStackBottomInset)
  const dispatch = useAppDispatch()
  const { discussionId, postId, showBoard, showHeader, showReplies, showStats, showRights, jumpToLastSeen, lastSeenPostId, shareId } =
    route.params
  const scope = JSON.stringify([route.key, discussionId, postId, showBoard, showHeader, showReplies, showStats, showRights])
  const store = useStore<RootState>()
  const readPage = useCallback(() => selectDiscussionPage(store.getState(), scope), [store, scope])
  const page = useAppSelector(state => selectDiscussionPage(state, scope)) || emptyDiscussionPage
  const localLastReadPostId = useAppSelector(state => selectLocalLastReadPostId(state, discussionId))
  return (
    <DiscussionView
      key={scope}
      ref={viewRef}
      scope={scope}
      page={page}
      localLastReadPostId={localLastReadPostId}
      readPage={readPage}
      dispatch={dispatch}
      navigation={navigation}
      id={discussionId}
      postId={postId}
      bottomInset={bottomInset}
      showBoard={showBoard}
      showHeader={showHeader}
      showReplies={showReplies}
      showStats={showStats}
      showRights={showRights}
      jumpToLastSeen={jumpToLastSeen}
      lastSeenPostId={lastSeenPostId}
      shareId={shareId}
      takeShare={() => shareId ? dispatch(claimShare(shareId, { type: 'discussion', discussionId })) : undefined}
      onDiscussionFetched={({ title }) => navigation.setOptions({ title })} //todo show uploaded files len if any
      onImages={(images, imgIndex) =>
        navigation.navigate('gallery', {
          images,
          imgIndex,
          onClose: (focusPostId: number) =>
            viewRef.current?.flushImageReveals()?.then(() => viewRef.current?.scrollToPostById(focusPostId)),
          onViewImage: (img: any) => viewRef.current?.revealPostImage(img),
          onRated: (updatedPost: any) => viewRef.current?.onPostRated(updatedPost),
        })
      }
    />
  )
}
