import React, { useEffect, useState } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { Text } from 'react-native-paper'
import { isContextLengthError, LlmQueueItem, Styling, t, useTheme } from '../../lib'
import { ButtonComponent } from '../ButtonComponent'
import { llmCardStyles } from './llmLibraryStyles'

type Props = {
  task: LlmQueueItem
  onRetry?: (taskId: string) => void
  onRetryPart?: (taskId: string) => void
  onDismiss?: (taskId: string) => void
}

export const LlmPendingItemCard: React.FC<Props> = ({ task, onRetry, onRetryPart, onDismiss }) => {
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = useTheme()
  const [seconds, setSeconds] = useState(Math.max(0, Math.floor((Date.now() - task.startedAt) / 1000)))

  useEffect(() => {
    if (task.status !== 'pending') {
      return
    }
    const interval = setInterval(() => {
      setSeconds(Math.max(0, Math.floor((Date.now() - task.startedAt) / 1000)))
    }, 1000)
    return () => clearInterval(interval)
  }, [task.startedAt, task.status])

  const isError = task.status === 'error'
  const isContextError = isError && isContextLengthError(task.error)
  const canRetry = isError && (onRetry || onRetryPart)
  const retryAction = canRetry
    ? isContextError
      ? {
          key: 'retryPart',
          label: t('llm.retryPart') || 'Zkusit část',
          color: colors.accent,
          onPress: () => (onRetryPart ? onRetryPart(task.id) : onRetry?.(task.id)),
        }
      : onRetry
      ? {
          key: 'retry',
          label: t('llm.retry'),
          color: colors.accent,
          onPress: () => onRetry(task.id),
        }
      : null
    : null

  const actions = [
    onDismiss && { key: 'dismiss', label: t('llm.cancel'), color: colors.faded, onPress: () => onDismiss(task.id) },
    retryAction,
  ].filter(Boolean) as { key: string; label: string; color: string; onPress: () => void }[]

  return (
    <View style={{ marginBottom: blocks.small }}>
      <View
        style={[
          llmCardStyles.header,
          {
            backgroundColor: colors.row,
            borderColor: isError ? colors.error : colors.primary,
            paddingHorizontal: blocks.medium,
            paddingVertical: blocks.medium,
          },
        ]}>
        <View style={Styling.groups.flexRowSpbCentered}>
          <Text numberOfLines={1} style={[llmCardStyles.title, { fontSize: fontSizes.p - 1, color: colors.text }]}>
            {task.discussionTitle || `#${task.discussionId}`}
          </Text>
          {isError ? (
            <Text style={{ color: colors.error, fontSize: fontSizes.small, marginLeft: blocks.medium }}>
              {t('llm.error')}
            </Text>
          ) : (
            <View style={[Styling.groups.flexRowCentered, { marginLeft: blocks.medium }]}>
              <ActivityIndicator size="small" color={colors.primary} style={{ marginRight: blocks.small }} />
              <Text style={{ color: colors.faded, fontSize: fontSizes.small }}>{`${seconds} s`}</Text>
            </View>
          )}
        </View>
        <Text numberOfLines={2} style={[llmCardStyles.details, { color: colors.faded, fontSize: fontSizes.small }]}>
          {task.prompt}
        </Text>
        {isError && !!task.error && (
          <Text selectable style={{ color: colors.error, fontSize: fontSizes.small, marginTop: blocks.small }}>
            {task.error}
          </Text>
        )}
      </View>
      {actions.length > 0 && (
        <View style={llmCardStyles.taskActions}>
          {actions.map(action => (
            <ButtonComponent
              key={action.key}
              label={action.label}
              color={action.color}
              fontSize={fontSizes.p}
              lineHeight={40}
              width={`${100 / actions.length}%`}
              onPress={action.onPress}
            />
          ))}
        </View>
      )}
    </View>
  )
}
