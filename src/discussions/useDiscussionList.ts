import { useCallback } from 'react'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { loadDiscussionList } from '../store/discussionListActions'
import { selectDiscussionList, type DiscussionListKind } from '../store/discussionLists'
import { selectSettings } from '../store/settings'
import { useSessionClient } from '../lib/SessionClientContext'
import { useTheme } from '../lib/Theme'
import { shouldFetchSeen } from './listPreferences'
import { useListFocus } from './useListFocus'

export function useDiscussionList(kind: DiscussionListKind, navigation: any) {
  const dispatch = useAppDispatch()
  const nyx = useSessionClient()
  const theme = useTheme()
  const list = useAppSelector(state => selectDiscussionList(state, kind))
  const config = useAppSelector(selectSettings)
  const includeSeen = useAppSelector(state => shouldFetchSeen(kind, state))
  const refresh = (force: boolean) => {
    if (nyx) void dispatch(loadDiscussionList(nyx, kind, force))
  }
  useListFocus(navigation, refresh, includeSeen)
  const showDiscussion = useCallback((discussionId: any, lastSeenPostId?: any) => {
    navigation.push('discussion', { discussionId, jumpToLastSeen: true, lastSeenPostId })
  }, [navigation])
  return { theme, list, config, refresh, showDiscussion }
}
