import React, { useEffect, useRef, useState } from 'react'
import {
  StyleProp,
  Text,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native'
import Icon from 'react-native-vector-icons/Feather'
import { useTheme } from '../lib'
import { doubleTapDeleteButtonStyles as styles } from './doubleTapDeleteButtonStyles'

type Props = {
  onDelete: () => void
  label?: string
  confirmLabel?: string
  iconSize?: number
  style?: StyleProp<ViewStyle>
  textStyle?: StyleProp<TextStyle>
  timeoutMs?: number
  disabled?: boolean
  idleBackgroundColor?: string
  iconColor?: string
  // borderless, transparent variant; the confirm state tints icon + label instead of the background
  flat?: boolean
}

export const DoubleTapDeleteButton: React.FC<Props> = ({
  onDelete,
  label = '',
  confirmLabel,
  iconSize = 14,
  style,
  textStyle,
  timeoutMs = 3500,
  disabled = false,
  idleBackgroundColor,
  iconColor,
  flat = false,
}) => {
  const { colors } = useTheme()
  const [confirming, setConfirming] = useState(false)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

  const handlePress = () => {
    if (disabled) return

    if (!confirming) {
      setConfirming(true)
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
      timerRef.current = setTimeout(() => {
        setConfirming(false)
      }, timeoutMs)
    } else {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
      setConfirming(false)
      onDelete()
    }
  }

  const dangerColor = '#DC2626'
  const textToShow = confirming ? confirmLabel || '' : label
  const spacer = confirmLabel ? (confirmLabel.length >= label.length ? confirmLabel : label) : textToShow
  const fgColor = confirming ? (flat ? dangerColor : '#FFFFFF') : iconColor || colors.text

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={disabled}
      style={[
        styles.button,
        flat && styles.flatButton,
        flat
          ? { backgroundColor: colors.transparent }
          : {
              backgroundColor: confirming ? dangerColor : idleBackgroundColor || colors.row || colors.surface,
              borderColor: confirming ? dangerColor : colors.disabled,
            },
        style,
      ]}>
      <Icon
        name={confirming ? 'check' : 'trash-2'}
        size={iconSize}
        color={fgColor}
      />
      {!!spacer && (
        <View style={styles.labelBox}>
          <Text style={[styles.text, styles.hiddenLabel, textStyle]} numberOfLines={1}>
            {spacer}
          </Text>
          {!!textToShow && (
            <Text style={[styles.text, styles.labelOverlay, { color: fgColor }, textStyle]} numberOfLines={1}>
              {textToShow}
            </Text>
          )}
        </View>
      )}
    </TouchableOpacity>
  )
}
