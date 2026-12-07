import React, { useEffect, useLayoutEffect, useState } from 'react'
import { ActivityIndicator, Keyboard, View } from 'react-native'
import { Button, Text, TouchableRipple } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import { LlmRangeSelection } from '../../lib'
import { isSummaryCopyLocked, LlmProviderId, Styling, t, useTheme } from '../../lib'
import { ButtonComponent } from '../ButtonComponent'
import { LlmDateFilterBar } from './LlmDateFilterBar'
import { LlmModelBar } from './LlmModelBar'
import { LlmPendingItemCard } from './LlmPendingItemCard'
import { LlmPostPicker } from './LlmPostPicker'
import { LlmPromptInput } from './LlmPromptInput'
import { LlmAnswerDock, LlmResultSection } from './LlmResultSection'
import { LlmSystemPromptBar } from './LlmSystemPromptBar'
import { LlmAnswerPhase } from './llmAnswerScroll'
import { llmAssistantFormStyles as styles } from './llmAssistantFormStyles'
import { useLlmAssistant } from './useLlmAssistant'

type Props = {
  discussionId: number | string
  discussionTitle: string
  posts: any[]
  apiKey: string
  provider?: LlmProviderId
  baseUrl?: string
  defaultModelId: string
  defaultModelName?: string
  systemPrompt?: string
  prompt: string
  onChangePrompt: (val: string) => void
  onLoadMorePosts?: () => Promise<number>
  onNavigateToPost?: (discussionId: number | string, postId?: number | string) => void
  onPromptFocus?: () => void
  onPromptLayout?: (y: number) => void
  agentAllowed?: boolean
  ttlMs?: number
  blockMessage?: string
  shown?: boolean
  onAnswerPhase?: (phase: LlmAnswerPhase) => void
  followAnswer?: boolean
  onStickActions?: (dock: LlmAnswerDock | null) => void
  onPostPicker?: (picker: React.ReactNode) => void
  onOpenPost?: (discussionId: number | string, postId?: number | string) => void
  onOpenImages?: (images: any[], imgIndex: number) => void
}

export const LlmAssistantTab: React.FC<Props> = props => {
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = useTheme()
  const a = useLlmAssistant(props)
  const { dateFilter, model, system } = a
  const [pickerOpen, setPickerOpen] = useState(false)
  const [draft, setDraft] = useState<LlmRangeSelection | null>(null)
  const canPick = a.matchedPosts.length > 0
  const live = a.stream
  const phase: LlmAnswerPhase = live ? 'streaming' : 'idle'
  const answer = live?.content ?? a.result?.response ?? ''
  const reasoning = live?.reasoning ?? a.result?.reasoning
  const answerPending = !!live
  const stickActions = !!props.followAnswer && (answerPending || !!a.result)

  useLayoutEffect(() => {
    props.onAnswerPhase?.(phase)
  }, [phase, props.onAnswerPhase])

  const { onPostPicker, onOpenPost, onOpenImages, discussionId } = props
  const { matchedPosts, setSelection } = a
  useEffect(() => {
    if (!pickerOpen || !draft) {
      onPostPicker?.(null)
      return
    }
    onPostPicker?.(
      <LlmPostPicker
        discussionId={discussionId}
        posts={matchedPosts}
        selection={draft}
        onChange={setDraft}
        onBack={() => setPickerOpen(false)}
        onConfirm={() => {
          setSelection(draft)
          setPickerOpen(false)
        }}
        onOpenPost={(nextDiscussionId, nextPostId) => onOpenPost?.(nextDiscussionId, nextPostId)}
        onOpenImages={(images, imgIndex) => onOpenImages?.(images, imgIndex)}
      />,
    )
  }, [pickerOpen, draft, matchedPosts, setSelection, onPostPicker, discussionId, onOpenPost, onOpenImages])

  useEffect(() => () => onPostPicker?.(null), [onPostPicker])

  return (
    <View style={{ paddingBottom: stickActions ? 0 : blocks.xlarge }}>
      <LlmModelBar
        apiKey={props.apiKey}
        provider={props.provider}
        baseUrl={props.baseUrl}
        currentModelId={model.modelId}
        currentModelName={model.modelName}
        isGlobalModel={model.isGlobalModel}
        onModelSelected={(m, saveAsGlobal) => {
          void model.chooseModel(m.id, m.name, saveAsGlobal)
        }}
      />
      <LlmSystemPromptBar
        systemPrompt={system.systemPrompt}
        isGlobalSystemPrompt={system.isGlobalSystemPrompt}
        onSystemPromptSave={(prompt, saveAsDefault) => {
          void system.saveSystemPrompt(prompt, saveAsDefault)
        }}
      />
      <LlmDateFilterBar
        datePreset={dateFilter.datePreset}
        dateFrom={dateFilter.dateFrom}
        dateTo={dateFilter.dateTo}
        onPresetChange={dateFilter.applyPreset}
        onDateFromChange={dateFilter.setDateFrom}
        onDateToChange={dateFilter.setDateTo}
      />

      <View style={[Styling.groups.flexRowSpbCentered, styles.postSelectionRow]}>
        <TouchableRipple
          style={styles.postSelectionFill}
          rippleColor={colors.ripple}
          disabled={!canPick}
          onPress={() => {
            setDraft(a.selection)
            setPickerOpen(true)
          }}>
          <View style={[Styling.groups.flexRowCentered, styles.postSelectionRow, { paddingLeft: blocks.medium }]}>
            <Text style={[styles.postSelectionFill, { color: colors.faded, fontSize: fontSizes.small }]}>
              {canPick
                ? `${t('llm.postsCount')}`.replace('%s', `${a.postCount}`).replace('%s', `${a.wordCount}`)
                : t('llm.noPosts')}
              {a.ignoredCount > 0 ? (
                <Text style={{ color: colors.error }}>
                  {`  ${`${t('llm.ignoredPosts')}`.replace('%s', `${a.ignoredCount}`)}`}
                </Text>
              ) : null}
            </Text>
            {canPick && (
              <Icon name="list" size={fontSizes.p} color={colors.text} style={{ marginRight: blocks.medium }} />
            )}
          </View>
        </TouchableRipple>
        {a.canLoadOlder &&
          (a.isLoadingOlder ? (
            <ActivityIndicator size="small" color={colors.primary} style={{ marginHorizontal: blocks.large }} />
          ) : (
            <Button uppercase={false} color={colors.accent} onPress={a.loadOlder}>
              {t('llm.loadOlder')}
            </Button>
          ))}
      </View>

      <View onLayout={e => props.onPromptLayout?.(e.nativeEvent.layout.y)}>
        <LlmPromptInput
          prompt={props.prompt}
          onChangePrompt={props.onChangePrompt}
          onFocus={props.onPromptFocus}
          disabled={a.isSending}
        />
      </View>

      <View style={[styles.promptActions, { marginTop: blocks.medium }]}>
        <ButtonComponent
          label={t('search.clear')}
          color={colors.faded}
          fontSize={fontSizes.p}
          width={'50%'}
          onPress={() => props.onChangePrompt('')}
        />
        <ButtonComponent
          label={a.isSending ? t('llm.sending') : t('llm.send')}
          color={a.canSend ? colors.accent : colors.disabled}
          isDisabled={!a.canSend}
          fontSize={fontSizes.p}
          width={'50%'}
          onPress={() => {
            Keyboard.dismiss()
            void a.send()
          }}
        />
      </View>

      {!!a.activeTask && (
        <LlmPendingItemCard
          task={a.activeTask}
          onRetry={taskId => {
            void a.retry(taskId)
          }}
          onRetryPart={taskId => {
            void a.retryPart(taskId)
          }}
          onDismiss={a.dismissTask}
        />
      )}

      {!!props.blockMessage && (
        <Text
          selectable
          style={{ color: colors.error, fontSize: fontSizes.small, paddingHorizontal: blocks.medium, marginTop: blocks.small }}>
          {props.blockMessage}
        </Text>
      )}

      {!!a.errorMessage && (
        <Text
          selectable
          style={{ color: colors.error, fontSize: fontSizes.small, paddingHorizontal: blocks.medium }}>
          {a.errorMessage}
        </Text>
      )}

      {(answerPending || !!a.result) && (
        <LlmResultSection
          result={answer}
          reasoning={reasoning}
          streaming={!!live}
          usage={answerPending ? undefined : a.result?.usage}
          durationMs={answerPending ? undefined : a.result?.durationMs}
          expiresAt={answerPending ? undefined : a.result?.expiresAt}
          onExpired={a.expireResult}
          onNewQuery={a.clearResult}
          onNavigateToPost={props.onNavigateToPost}
          copyLocked={isSummaryCopyLocked({
            clubTtlMs: props.ttlMs,
            sameClub: true,
            expiresAt: live ? null : a.result?.expiresAt,
          })}
          shown={props.shown !== false}
          stickActions={stickActions}
          onStickActions={props.onStickActions}
        />
      )}
    </View>
  )
}
