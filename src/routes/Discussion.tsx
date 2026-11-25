import { useAppDispatch } from '../store/hooks'
import { claimShare } from '../store/incomingShares'
import React, { useRef } from 'react'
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
  return (
    <DiscussionView
      ref={viewRef}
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
      onDiscussionFetched={({ title, uploadedFiles }) => navigation.setOptions({ title })} //todo show uploaded files len if any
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
