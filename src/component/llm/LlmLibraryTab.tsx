import React, { useCallback, useMemo, useState } from 'react'
import { FlatList, View } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { Text } from 'react-native-paper'
import {
  clearLlmHistory,
  deleteLlmHistoryEntry,
  LlmQueue,
  notifySecureLayout,
  t,
  useTheme,
} from '../../lib'
import { useAppDispatch, useAppSelector } from '../../store/hooks'
import { selectLlmHistory, selectLlmTasks } from '../../store/llm'
import { bindLlmQueue, withLlmSession } from '../../store/llmBinding'
import { DoubleTapDeleteButton } from '../DoubleTapDeleteButton'
import { LlmLibraryFilterBar, ScopeFilter, SortOrder } from './LlmLibraryFilterBar'
import { LlmLibraryItemCard } from './LlmLibraryItemCard'
import { LlmPendingItemCard } from './LlmPendingItemCard'

type Props = {
  activeDiscussionId?: number | string
  onUsePrompt: (prompt: string) => void
  onNavigateToPost?: (discussionId: number | string, postId?: number | string) => void
  clubTtlMs?: number
}

export const LlmLibraryTab: React.FC<Props> = ({
  activeDiscussionId,
  onUsePrompt,
  onNavigateToPost,
  clubTtlMs,
}) => {
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = useTheme()
  const dispatch = useAppDispatch()
  const history = useAppSelector(selectLlmHistory)
  const pendingTasks = useAppSelector(selectLlmTasks)
  const [search, setSearch] = useState('')
  const [scope, setScope] = useState<ScopeFilter>(activeDiscussionId ? 'discussion' : 'all')
  const [sort, setSort] = useState<SortOrder>('newest')

  useFocusEffect(useCallback(() => {
    dispatch(bindLlmQueue(true))
  }, [dispatch]))

  const filteredPendingTasks = useMemo(() => {
    let result = pendingTasks
    if (scope === 'discussion' && activeDiscussionId) {
      result = result.filter(item => `${item.discussionId}` === `${activeDiscussionId}`)
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      result = result.filter(
        item =>
          item.discussionTitle?.toLowerCase().includes(q) ||
          item.prompt?.toLowerCase().includes(q) ||
          item.modelName?.toLowerCase().includes(q) ||
          item.modelId?.toLowerCase().includes(q),
      )
    }
    return result
  }, [pendingTasks, scope, activeDiscussionId, search])

  const filteredAndSortedHistory = useMemo(() => {
    let result = history
    if (scope === 'discussion' && activeDiscussionId) {
      result = result.filter(item => `${item.discussionId}` === `${activeDiscussionId}`)
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      result = result.filter(
        item =>
          item.discussionTitle?.toLowerCase().includes(q) ||
          item.prompt?.toLowerCase().includes(q) ||
          item.response?.toLowerCase().includes(q) ||
          item.modelName?.toLowerCase().includes(q) ||
          item.modelId?.toLowerCase().includes(q),
      )
    }
    return [...result].sort((a, b) => {
      if (sort === 'newest') return (b.createdAt || '').localeCompare(a.createdAt || '')
      if (sort === 'oldest') return (a.createdAt || '').localeCompare(b.createdAt || '')
      if (sort === 'discussion') return (a.discussionTitle || '').localeCompare(b.discussionTitle || '')
      if (sort === 'duration') return (b.durationMs || 0) - (a.durationMs || 0)
      return 0
    })
  }, [history, scope, activeDiscussionId, search, sort])

  return (
    <View style={{ flex: 1 }}>
      <LlmLibraryFilterBar
        search={search}
        onSearchChange={setSearch}
        scope={scope}
        onScopeChange={setScope}
        sort={sort}
        onSortChange={setSort}
        hasActiveDiscussion={!!activeDiscussionId}
      />

      <FlatList
        data={filteredAndSortedHistory}
        keyExtractor={item => item.id}
        onScroll={notifySecureLayout}
        scrollEventThrottle={32}
        ListHeaderComponent={
          filteredPendingTasks.length > 0 ? (
            <View>
              {filteredPendingTasks.map(task => (
                <LlmPendingItemCard
                  key={task.id}
                  task={task}
                  onRetry={taskId => dispatch(withLlmSession(() => LlmQueue.retryTask(taskId)))}
                  onRetryPart={taskId => dispatch(withLlmSession(() => LlmQueue.retryTaskTrimmed(taskId)))}
                  onDismiss={taskId => dispatch(withLlmSession(() => LlmQueue.dismissTask(taskId)))}
                />
              ))}
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <LlmLibraryItemCard
            item={item}
            query={search}
            clubTtlMs={clubTtlMs}
            activeDiscussionId={activeDiscussionId}
            onDelete={id => dispatch(withLlmSession(() => deleteLlmHistoryEntry(id)))}
            onUsePrompt={onUsePrompt}
            onNavigateToPost={onNavigateToPost}
          />
        )}
        ListEmptyComponent={
          filteredPendingTasks.length === 0 ? (
            <Text style={{ color: colors.faded, fontSize: fontSizes.p, padding: blocks.large, textAlign: 'center' }}>
              {search.trim() ? t('llm.noFilteredHistory') : t('llm.noHistory')}
            </Text>
          ) : null
        }
        ListFooterComponent={
          history.length > 0 ? (
            <View style={{ alignItems: 'center', marginVertical: blocks.large }}>
              <DoubleTapDeleteButton
                onDelete={() => dispatch(withLlmSession(clearLlmHistory))}
                label={t('llm.clearAll')}
                iconSize={fontSizes.p}
                textStyle={{ fontSize: fontSizes.p, fontWeight: '400' }}
                flat
                style={{ padding: blocks.medium }}
              />
            </View>
          ) : null
        }
        contentContainerStyle={{ paddingBottom: 30 }}
      />
    </View>
  )
}
