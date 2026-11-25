import { useCallback, useContext } from 'react'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { loadDiscussionList } from '../store/discussionListActions'
import { selectDiscussionList, type DiscussionListKind } from '../store/discussionLists'
import { selectSettings } from '../store/settings'
import { MainContext } from '../lib/MainContext'
import { shouldFetchSeen } from './listPreferences'
import { useListFocus } from './useListFocus'

export function useDiscussionList(kind: DiscussionListKind, navigation: any) {
  const dispatch = useAppDispatch()
  const { nyx, refs, theme } = useContext(MainContext)
  const list = useAppSelector(state => selectDiscussionList(state, kind))
  const config = useAppSelector(selectSettings)
  const includeSeen = useAppSelector(state => shouldFetchSeen(kind, state))
  const refresh = (force: boolean) => {
    if (nyx) void dispatch(loadDiscussionList(nyx, kind, force || refs.lastDiscussionViewedAt > list.fetchedAt))
  }
  useListFocus(navigation, refresh, includeSeen)
  const showDiscussion = useCallback((discussionId: any, lastSeenPostId?: any) => {
    refs.lastDiscussionViewedAt = Date.now()
    navigation.push('discussion', { discussionId, jumpToLastSeen: true, lastSeenPostId })
  }, [navigation, refs])
  return { theme, list, config, refresh, showDiscussion }
}
