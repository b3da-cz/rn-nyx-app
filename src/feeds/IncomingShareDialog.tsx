import React, { useEffect } from 'react'
import { Platform, ToastAndroid } from 'react-native'
import { ShareTargetDialog } from '../component'
import { openLocalTextFile } from '../lib/textFilePrompt'
import { navigationRef } from '../lib/navigationRef'
import type { Nyx } from '../lib/Nyx'
import { acknowledgeShare, getInitialShare, subscribeShareReceived, type SharedData } from '../lib/shareReceiver'
import { t } from '../lib/Strings'
import type { Theme } from '../lib/Theme'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { assignShareDestination, claimShare, selectIncomingShare, shareReceived, shareRemoved, type ShareDestination } from '../store/incomingShares'
import { navigateToFeed } from './navigateToFeed'

export function IncomingShareDialog({ nyx, theme, ready }: { nyx: Nyx; theme: Theme; ready: boolean }) {
  const dispatch = useAppDispatch()
  const share = useAppSelector(selectIncomingShare)
  useEffect(() => {
    if (Platform.OS !== 'android') return
    let active = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const receive = (data: SharedData) => {
      if (!active) return
      dispatch(shareReceived(data))
      void acknowledgeShare(data.id)
    }
    const unsubscribe = subscribeShareReceived(receive)
    const poll = async (attempt: number) => {
      const data = await getInitialShare()
      if (!active) return
      if (data) receive(data)
      else if (attempt < 7) timer = setTimeout(() => { void poll(attempt + 1) }, 300)
    }
    void poll(0)
    return () => {
      active = false
      if (timer) clearTimeout(timer)
      unsubscribe()
    }
  }, [dispatch])

  useEffect(() => {
    if (!ready || share?.purpose !== 'open') return
    const data = dispatch(claimShare(share.id, 'open'))
    if (data?.tooBig) ToastAndroid.show(t('file.tooBig'), ToastAndroid.LONG)
    else if (data?.file?.uri) openLocalTextFile(data.file.uri, data.file.name || 'file.txt')
  }, [dispatch, ready, share])

  const routeShare = (destination: ShareDestination, data: SharedData) => {
    if (share?.id !== data.id || !navigationRef.isReady()) return
    if (!dispatch(assignShareDestination(data.id, destination))) return
    if (navigationRef.getCurrentRoute()?.name === 'gallery' && navigationRef.canGoBack()) navigationRef.goBack()
    if (destination.type === 'mail') navigateToFeed('mailStack', { shareId: data.id })
    else navigationRef.navigate('discussion', { discussionId: destination.discussionId, shareId: data.id })
  }
  return (
    <ShareTargetDialog
      key={share?.id}
      visible={!!share && ready && share.purpose !== 'open'}
      sharedData={share?.purpose === 'open' ? null : share}
      nyx={nyx}
      theme={theme}
      onSelectDestination={routeShare}
      onDismiss={() => { if (share) dispatch(shareRemoved(share.id)) }}
    />
  )
}
