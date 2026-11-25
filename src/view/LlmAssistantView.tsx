import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Keyboard, ScrollView, View } from 'react-native'
import { IconButton, Text } from 'react-native-paper'
import {
  AgentRule,
  agentRuleSource,
  canUseAgent,
  defaultAgentRule,
  emptyViewerRights,
  formatAgentTtlLabel,
  getDistinctPosts,
  activeLlmModel,
  llmConnectionFromConfig,
  notifySecureLayout,
  parseAgentRule,
  showNotificationBanner,
  signedInUsername,
  Storage,
  Styling,
  t,
  useTheme,
  ViewerClubRights,
  viewerRightsFromDiscussion,
} from '../lib'
import { LlmAssistantTab, LlmLibraryTab, LlmSegmentedRow } from '../component/llm'
import { LlmAnswerDock } from '../component/llm/LlmResultSection'
import { getLlmCredentials } from '../settings/persistence'
import { showGallery } from '../routes/showGallery'
import type { GalleryImage } from '../store/gallery'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectLlmHistory } from '../store/llm'
import { useLlmAnswerScroll } from '../component/llm/useLlmAnswerScroll'
import { selectSettings } from '../store/settings'
import { useSessionClient } from '../lib/SessionClientContext'

const ANSWER_DOCK_MARGIN = 8

type Props = {
  navigation: any
  discussionId?: number | string
  discussionTitle?: string
  initialPosts?: any[]
  agentRule?: AgentRule
  viewerRights?: ViewerClubRights
}

type TabType = 'assistant' | 'library'

export const LlmAssistantView: React.FC<Props> = ({
  navigation,
  discussionId,
  discussionTitle,
  initialPosts = [],
  agentRule,
  viewerRights,
}) => {
  const dispatch = useAppDispatch()
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = useTheme()
  const config = useAppSelector(selectSettings)
  const llmConnection = llmConnectionFromConfig({ ...config, ...getLlmCredentials() })
  const activeModel = activeLlmModel(config)
  const nyx = useSessionClient()

  const [activeTab, setActiveTab] = useState<TabType>(discussionId ? 'assistant' : 'library')
  const [prompt, setPrompt] = useState('')
  const [posts, setPosts] = useState<any[]>(initialPosts)
  const postsRef = useRef(posts)
  postsRef.current = posts
  const historyCount = useAppSelector(state => selectLlmHistory(state).length)
  const [keyboardHeight, setKeyboardHeight] = useState(0)
  const [rule, setRule] = useState<AgentRule>(agentRule || defaultAgentRule())
  const [rights, setRights] = useState<ViewerClubRights>(viewerRights || emptyViewerRights(signedInUsername(nyx)))
  const [policyReady, setPolicyReady] = useState(!discussionId || !!agentRule)
  const [verifyFailed, setVerifyFailed] = useState(false)
  const deniedNotice = useRef(false)

  const seededPosts = useRef(initialPosts)
  const isPromptFocusedRef = useRef(false)
  const promptLayoutYRef = useRef(0)
  const scrollRef = useRef<ScrollView>(null)
  const [postPicker, setPostPicker] = useState<React.ReactNode>(null)
  const onPostPicker = useCallback((node: React.ReactNode) => {
    setPostPicker(node)
  }, [])
  const openDiscussionPost = useCallback((id: number | string, postId?: number | string) => {
    navigation.push('discussion', {
      discussionId: Number(id),
      postId: postId ? Number(postId) : undefined,
    })
  }, [navigation])
  const openImages = useCallback((images: GalleryImage[], imgIndex: number) => {
    showGallery(dispatch, navigation, { images, imgIndex })
  }, [dispatch, navigation])
  const [followAnswer, setFollowAnswer] = useState(false)
  const [answerDock, setAnswerDock] = useState<LlmAnswerDock | null>(null)
  const answerScroll = useLlmAnswerScroll(scrollRef, setFollowAnswer)
  const onStickActions = useCallback((dock: LlmAnswerDock | null) => {
    setAnswerDock(dock)
  }, [])

  useEffect(() => {
    if (!discussionId) {
      return
    }
    let cancelled = false
    void Storage.getLlmClubPrompt(discussionId).then(savedPrompt => {
      if (!cancelled && savedPrompt) {
        setPrompt(savedPrompt)
      }
    })
    return () => {
      cancelled = true
    }
  }, [discussionId])

  const handlePromptChange = useCallback(
    (val: string) => {
      setPrompt(val)
      if (discussionId) {
        void Storage.setLlmClubPrompt(discussionId, val)
      }
    },
    [discussionId],
  )

  const scrollToPrompt = () => {
    answerScroll.markIntentionalScroll()
    setTimeout(() => {
      scrollRef.current?.scrollTo({ y: Math.max(0, promptLayoutYRef.current - 8), animated: true })
    }, 50)
  }

  useEffect(() => {
    notifySecureLayout()
  }, [activeTab])

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', e => {
      setKeyboardHeight(e.endCoordinates.height)
      notifySecureLayout()
      if (isPromptFocusedRef.current) {
        scrollToPrompt()
      }
    })
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0)
      isPromptFocusedRef.current = false
      notifySecureLayout()
    })
    return () => {
      showSub.remove()
      hideSub.remove()
    }
  }, [])

  useEffect(() => {
    if (seededPosts.current.length > 0) {
      setPosts(seededPosts.current)
    }
    if (!discussionId) {
      setPolicyReady(true)
      return
    }
    if (!nyx) {
      return
    }
    let cancelled = false
    const hadRule = !!agentRule
    nyx.api
      .getDiscussion(`${discussionId}`)
      .then((res: any) => {
        if (cancelled) {
          return
        }
        if (!res?.discussion_common) {
          if (!hadRule) {
            setVerifyFailed(true)
            setPolicyReady(true)
          }
          return
        }
        setRule(parseAgentRule(agentRuleSource(res.discussion_common.discussion_specific_data?.header)))
        setRights(viewerRightsFromDiscussion(res.discussion_common, signedInUsername(nyx)))
        setVerifyFailed(false)
        setPolicyReady(true)
        if (res?.posts?.length) {
          setPosts(prev => {
            const merged = getDistinctPosts(res.posts, prev)
            postsRef.current = merged
            return merged
          })
        }
      })
      .catch((e: any) => {
        console.warn('Failed to read club agent rules', e)
        if (cancelled) {
          return
        }
        if (!hadRule) {
          setVerifyFailed(true)
          setPolicyReady(true)
        }
      })
    return () => {
      cancelled = true
    }
  }, [discussionId, nyx, agentRule])

  const agentAllowed = !discussionId || (policyReady && !verifyFailed && canUseAgent(rule, rights))
  const rightsDenied = !!discussionId && policyReady && !verifyFailed && !agentAllowed
  const ttlLabel = formatAgentTtlLabel(rule)
  const blockMessage = !discussionId
    ? undefined
    : verifyFailed
      ? t('llm.agentsVerifyFailed')
      : policyReady && !agentAllowed
        ? t('llm.agentsDeniedBody')
        : undefined

  useEffect(() => {
    if (!rightsDenied || deniedNotice.current) {
      return
    }
    deniedNotice.current = true
    showNotificationBanner({
      title: t('llm.agentsDeniedTitle'),
      body: t('llm.agentsDeniedBody'),
      tintColor: colors.error,
      icon: 'slash',
    })
  }, [rightsDenied, colors.error])

  const handleLoadOlderPosts = async (): Promise<number> => {
    if (!discussionId || !nyx || postsRef.current.length === 0) {
      return 0
    }
    const currentList = postsRef.current
    const valid = currentList.filter(p => p && p.id != null && p.location !== 'header')
    if (valid.length === 0) {
      return 0
    }
    const bottomPost = valid.reduce((oldest, current) => {
      if (!oldest) {
        return current
      }
      const oldId = Number(oldest.id)
      const curId = Number(current.id)
      if (!isNaN(oldId) && !isNaN(curId)) {
        return curId < oldId ? current : oldest
      }
      return (current.inserted_at || '') < (oldest.inserted_at || '') ? current : oldest
    }, null as any)

    const bottomPostId = bottomPost?.id
    if (!bottomPostId) {
      return 0
    }
    const res: any = await nyx.api.getDiscussion(`${discussionId}?order=older_than&from_id=${bottomPostId}`)
    if (res?.posts?.length > 0) {
      const merged = getDistinctPosts(res.posts, postsRef.current)
      postsRef.current = merged
      setPosts(merged)
      return res.posts.length
    }
    return 0
  }

  const handleNavigateToPost = (navDiscussionId: number | string, postId?: number | string) => {
    navigation.push('discussion', {
      discussionId: Number(navDiscussionId),
      postId: postId ? Number(postId) : undefined,
    })
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[Styling.groups.flexRowCentered, { minHeight: 50 }]}>
        <IconButton
          icon={'arrow-left'}
          size={25}
          style={{ marginLeft: 10 }}
          color={colors.primary}
          rippleColor={colors.ripple}
          onPress={() => navigation.goBack()}
        />
        <Text
          numberOfLines={1}
          style={{ flex: 1, fontSize: fontSizes.p + 2, marginLeft: blocks.large, marginRight: blocks.small }}>
          {discussionTitle || t('llm.title')}
        </Text>
        {!!discussionId && rule.found && (
          <View style={{ alignItems: 'flex-end', marginRight: blocks.medium }}>
            <Text style={{ color: rightsDenied ? colors.error : colors.text, fontSize: fontSizes.small }}>{rule.role}</Text>
            {!!ttlLabel && (
              <Text style={{ color: colors.error, fontSize: fontSizes.small }}>{ttlLabel}</Text>
            )}
          </View>
        )}
      </View>
      {!!discussionId && (
        <LlmSegmentedRow
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { key: 'assistant', label: t('llm.tabAssistant') },
            { key: 'library', label: `${t('llm.tabLibrary')}${historyCount > 0 ? ` (${historyCount})` : ''}` },
          ]}
        />
      )}
      {!!discussionId && (
        <View style={{ flex: 1, display: activeTab === 'assistant' ? 'flex' : 'none' }}>
          <ScrollView
            ref={scrollRef}
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingBottom: answerDock
                ? keyboardHeight + answerDock.height + ANSWER_DOCK_MARGIN * 2
                : keyboardHeight > 0
                  ? keyboardHeight + 40
                  : 12,
            }}
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={16}
            onScroll={event => {
              notifySecureLayout()
              answerScroll.onScroll(event)
            }}
            onContentSizeChange={answerScroll.onContentSizeChange}
            onScrollBeginDrag={answerScroll.onScrollBeginDrag}
            onScrollEndDrag={answerScroll.onScrollEndDrag}
            onMomentumScrollBegin={answerScroll.onMomentumScrollBegin}
            onMomentumScrollEnd={answerScroll.onMomentumScrollEnd}>
            <LlmAssistantTab
              discussionId={discussionId}
              discussionTitle={discussionTitle || ''}
              posts={posts}
              apiKey={llmConnection.apiKey}
              provider={llmConnection.provider}
              baseUrl={llmConnection.baseUrl}
              defaultModelId={activeModel.id}
              defaultModelName={activeModel.name}
              systemPrompt={config.llmSystemPrompt}
              prompt={prompt}
              onChangePrompt={handlePromptChange}
              onLoadMorePosts={handleLoadOlderPosts}
              onNavigateToPost={handleNavigateToPost}
              onPromptFocus={() => {
                isPromptFocusedRef.current = true
                scrollToPrompt()
              }}
              onPromptLayout={y => {
                promptLayoutYRef.current = y
              }}
              agentAllowed={agentAllowed}
              ttlMs={rule.found ? rule.ttlMs : 0}
              blockMessage={blockMessage}
              shown={activeTab === 'assistant'}
              onAnswerPhase={answerScroll.onAnswerPhase}
              followAnswer={followAnswer}
              onStickActions={onStickActions}
              onPostPicker={onPostPicker}
              onOpenPost={openDiscussionPost}
              onOpenImages={openImages}
            />
          </ScrollView>
          {!!answerDock && activeTab === 'assistant' && (
            <View
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: keyboardHeight,
                paddingBottom: ANSWER_DOCK_MARGIN,
                backgroundColor: colors.background,
                zIndex: 2,
              }}>
              {answerDock.node}
            </View>
          )}
        </View>
      )}
      {!!postPicker && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 5,
            backgroundColor: colors.background,
          }}>
          {postPicker}
        </View>
      )}
      {activeTab !== 'assistant' && (
        <LlmLibraryTab
          activeDiscussionId={discussionId}
          clubTtlMs={rule.found ? rule.ttlMs : 0}
          onUsePrompt={usedPrompt => {
            handlePromptChange(usedPrompt)
            setActiveTab('assistant')
          }}
          onNavigateToPost={handleNavigateToPost}
        />
      )}
    </View>
  )
}
