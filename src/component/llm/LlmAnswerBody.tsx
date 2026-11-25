import React from 'react'
import { Text, View } from 'react-native'
import { useTheme } from '../../lib'
import { MarkdownViewComponent } from '../MarkdownViewComponent'
import { SearchHighlight } from '../SearchHighlight'
import { selectSettings, selectTextSelectionEnabled } from '../../store/settings'
import { useAppSelector } from '../../store/hooks'

type Props = {
  content: string
  pending?: string
  isRaw?: boolean
  query?: string
  copyLocked?: boolean
  onNavigateToPost?: (discussionId: number | string, postId?: number | string) => void
}

// Answer text laid out like post content (plain background, side padding).
export const LlmAnswerBody = ({ content, pending, isRaw, query, copyLocked, onNavigateToPost }: Props) => {
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = useTheme()
  const textSelectionEnabled = useAppSelector(selectTextSelectionEnabled)
  const selectable = !copyLocked && textSelectionEnabled
  const showUserAvatars = useAppSelector(state => selectSettings(state).isLlmUserAvatarsEnabled !== false)
  return (
    <View style={{ paddingHorizontal: blocks.medium, paddingTop: blocks.small }}>
      {isRaw ? (
        <SearchHighlight
          selectable={selectable}
          text={`${content}${pending || ''}`}
          query={query}
          style={{ color: colors.text, fontSize: fontSizes.p }}
        />
      ) : (
        <>
          {!!content && (
            <MarkdownViewComponent
              content={content}
              query={query}
              selectable={selectable}
              showUserAvatars={showUserAvatars}
              onNavigateToPost={onNavigateToPost}
            />
          )}
          {!!pending && (
            <Text selectable={selectable} style={{ color: colors.text, fontSize: fontSizes.p }}>
              {pending}
            </Text>
          )}
        </>
      )}
    </View>
  )
}
