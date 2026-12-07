import React, { useEffect, useRef, useState } from 'react'
import { FlatList, View } from 'react-native'
import { useIsFocused } from '@react-navigation/native'
import { FetchProgressComponent, FormRowSelectComponent, MessageBoxDialog, PostComponent, type MessageBoxDialogInstance } from '../component'
import { galleryImagesFromPosts, toGalleryImages } from '../lib/Util'
import { resolveFetchProgressMode } from '../lib/fetchProgress'
import { useListFocus } from '../discussions/useListFocus'
import { showGallery } from '../routes/showGallery'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { claimShare } from '../store/incomingShares'
import { mailFeedKey, mailReminderChanged, selectFeed, selectMailConversations, selectMailRecipient } from '../store/feeds'
import { loadMail, refreshLatestMail, selectMailConversation } from '../store/mailActions'
import { selectSettings } from '../store/settings'
import { useSessionClient } from '../lib/SessionClientContext'
import { useTheme } from '../lib/Theme'
import { listScreenStyles } from './listScreenStyles'

type Props = {
  navigation: any
  shareId?: string
  composeUsername?: string
  composeAt?: number
}

export function MailView({ navigation, shareId, composeUsername, composeAt }: Props) {
  const dispatch = useAppDispatch()
  const nyx = useSessionClient()
  const theme = useTheme()
  const focused = useIsFocused()
  const recipient = useAppSelector(selectMailRecipient)
  const conversations = useAppSelector(selectMailConversations)
  const key = mailFeedKey(recipient)
  const feed = useAppSelector(state => selectFeed(state, key))
  const mode = useAppSelector(state => resolveFetchProgressMode(selectSettings(state), 'lists'))
  const composer = useRef<MessageBoxDialogInstance | null>(null)
  const lastComposeAt = useRef<number | undefined>(undefined)
  const [replyTo, setReplyTo] = useState<string>()
  const fontSize = theme?.metrics?.fontSizes?.p
  const refresh = (force: boolean) => { if (nyx) void dispatch(loadMail(nyx, fontSize, { force })) }
  useListFocus(navigation, refresh)

  useEffect(() => {
    if (!focused || !nyx || !composeUsername || !composeAt || lastComposeAt.current === composeAt) return
    lastComposeAt.current = composeAt
    setReplyTo(composeUsername)
    void dispatch(selectMailConversation(nyx, fontSize, composeUsername))
  }, [composeAt, composeUsername, dispatch, focused, fontSize, nyx])

  useEffect(() => {
    if (!focused || !replyTo || replyTo !== recipient || !composer.current) return
    composer.current.showDialog()
    setReplyTo(undefined)
  }, [focused, recipient, replyTo])

  useEffect(() => {
    if (!focused || !shareId || !composer.current) return
    const share = dispatch(claimShare(shareId, { type: 'mail' }))
    if (!share) return
    void composer.current.openSharedContent(share)
  }, [dispatch, focused, shareId])

  if (!nyx || !theme?.colors) return null
  const refreshAfterWrite = () => { void dispatch(refreshLatestMail(nyx, fontSize)) }
  const selectRecipient = (value: string) => dispatch(selectMailConversation(nyx, fontSize, value))
  const reply = (username: string) => composer.current?.openMailReply(username)
  const showImages = (image: any) => {
    const { images, imgIndex } = toGalleryImages(image, galleryImagesFromPosts(feed.items))
    showGallery(dispatch, navigation, { images, imgIndex, source: { type: 'feeds', keys: [key], fontSize } }, image)
  }
  const showProgress = mode !== 'off' && feed.fetching
  const listEmpty = !feed.items.length
  return (
    <View style={[listScreenStyles.fill, { backgroundColor: theme.colors.background }]}>
      {!!conversations.length && (
        <FormRowSelectComponent
          hasAll
          value={recipient}
          onSelect={selectRecipient}
          options={conversations.map(c => ({
            value: c.username,
            icon: c.has_unread_mail ? 'message-alert' : c.incoming ? 'message-arrow-right-outline' : 'message-outline',
          }))}
        />
      )}
      {showProgress && !listEmpty && (
        <FetchProgressComponent progress={feed.progress} fill={false} detailed={mode === 'detailed'} />
      )}
      <FlatList
        style={listScreenStyles.fill}
        data={feed.items}
        extraData={theme}
        keyExtractor={item => String(item.id)}
        refreshing={feed.fetching && !showProgress}
        onRefresh={() => refresh(true)}
        onEndReached={() => { void dispatch(loadMail(nyx, fontSize, { older: true })) }}
        onEndReachedThreshold={0.01}
        contentContainerStyle={listEmpty ? listScreenStyles.emptyContent : undefined}
        ListEmptyComponent={showProgress ? <FetchProgressComponent progress={feed.progress} fill detailed={mode === 'detailed'} /> : null}
        renderItem={({ item }) => (
          <PostComponent
            post={item}
            nyx={nyx}
            isReply={item.incoming}
            isUnread={item.unread}
            isHeaderInteractive
            isHeaderPressable
            mailMode
            onHeaderPress={() => reply(item.username)}
            onReply={(_discussionId, _postId, username) => reply(username || item.username)}
            onDiscussionDetailShow={(discussionId, postId) => navigation.push('discussion', { discussionId, postId })}
            onImage={showImages}
            onDelete={refreshAfterWrite}
            onReminder={post => dispatch(mailReminderChanged({ id: post.id, reminder: !!post.reminder }))}
          />
        )}
      />
      <MessageBoxDialog
        dispatch={dispatch}
        ref={composer}
        nyx={nyx}
        params={{ mailRecipient: recipient === 'all' ? '' : recipient }}
        fabBackgroundColor={theme.colors.secondary}
        fabIcon="email"
        isVisible={focused}
        onSend={refreshAfterWrite}
      />
    </View>
  )
}
