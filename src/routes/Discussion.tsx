import { useStore } from 'react-redux'
import { useSessionClient } from '../lib/SessionClientContext'
import { useTheme } from '../lib/Theme'
import { selectBlockedUsers, selectFilters, selectSettings } from '../store/settings'
import { listenToDiscussionGallery } from '../discussions/discussionGallery'
import { emptyDiscussionPage, selectDiscussionPage } from '../store/discussionPages'
import type { RootState } from '../store/store'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectLocalLastReadPostId } from '../store/localLastRead'
import { claimShare } from '../store/incomingShares'
import React, { useCallback, useEffect, useRef } from 'react'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { androidStackBottomInset } from '../component'
import { DiscussionView } from '../view'

export const Discussion = ({ navigation, route }) => {
  const viewRef = useRef<DiscussionView>(null)
  const insets = useSafeAreaInsets()
  const bottomInset = Math.max(insets.bottom, androidStackBottomInset)
  const dispatch = useAppDispatch()
  const nyx = useSessionClient()
  const theme = useTheme()
  const config = useAppSelector(selectSettings)
  const filters = useAppSelector(selectFilters)
  const blockedUsers = useAppSelector(selectBlockedUsers)
  const { discussionId, postId, showBoard, showHeader, showReplies, showStats, showRights, jumpToLastSeen, lastSeenPostId, shareId } =
    route.params
  const scope = JSON.stringify([route.key, discussionId, postId, showBoard, showHeader, showReplies, showStats, showRights])
  const store = useStore<RootState>()
  const readPage = useCallback(() => selectDiscussionPage(store.getState(), scope), [store, scope])
  const page = useAppSelector(state => selectDiscussionPage(state, scope)) || emptyDiscussionPage
  const localLastReadPostId = useAppSelector(state => selectLocalLastReadPostId(state, discussionId))
  useEffect(() => listenToDiscussionGallery(dispatch, () => viewRef.current), [dispatch])
  return (
    <DiscussionView
      key={scope}
      ref={viewRef}
      {...{ nyx, theme, config, filters, blockedUsers }}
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
    />
  )
}
