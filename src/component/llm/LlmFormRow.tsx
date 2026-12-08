import React from 'react'
import { Switch, View } from 'react-native'
import { Button, Text } from 'react-native-paper'
import { useTheme } from '../../lib'
import { llmFormRowStyles as styles } from './llmAssistantFormStyles'

type Props = {
  label: string
  value?: string
  valueColor?: string
  toggle?: boolean
  onToggle?: (val: boolean) => void
  onPress?: () => void
  children?: React.ReactNode
  progressRatio?: number
  progressColor?: string
}

// Same look as the events filter rows: surface strip, faded label on the left, value / control on the right.
export const LlmFormRow = ({
  label,
  value,
  valueColor,
  toggle,
  onToggle,
  onPress,
  children,
  progressRatio,
  progressColor,
}: Props) => {
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = useTheme()
  const isToggle = typeof onToggle === 'function'
  const hasProgress = progressRatio != null && Number.isFinite(progressRatio)
  const clampedRatio = hasProgress ? Math.min(1, Math.max(0, progressRatio!)) : 0
  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: colors.surface,
          marginBottom: blocks.small,
          paddingLeft: blocks.medium,
          paddingRight: isToggle ? blocks.medium : 0,
        },
      ]}>
      <Text
        numberOfLines={1}
        style={[styles.label, { color: colors.faded, fontSize: fontSizes.p, marginRight: blocks.medium }]}
        onPress={isToggle ? () => onToggle!(!toggle) : onPress}>
        {label}
      </Text>
      {isToggle ? (
        <Switch
          thumbColor={toggle ? colors.primary : colors.disabled}
          onValueChange={val => onToggle!(val)}
          value={!!toggle}
        />
      ) : children ? (
        <View style={[styles.controls, styles.shrink]}>{children}</View>
      ) : (
        <Button
          onPress={onPress}
          disabled={!onPress}
          uppercase={false}
          color={valueColor || colors.text}
          style={styles.shrink}>
          {`${value ?? ''}`}
        </Button>
      )}
      {hasProgress && (
        <View style={[styles.progressTrack, styles.progressHeight, { backgroundColor: colors.border }]}>
          <View
            style={[
              styles.progressHeight,
              { width: `${clampedRatio * 100}%`, backgroundColor: progressColor || colors.primary },
            ]}
          />
        </View>
      )}
    </View>
  )
}
