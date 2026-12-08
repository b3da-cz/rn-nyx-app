import React from 'react'
import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import type { ViewStyle } from 'react-native'
import Icon from 'react-native-vector-icons/Feather'
import { TouchableRipple } from 'react-native-paper'
import { Theme } from '../lib'

import { stackHeaderStyles as styles } from './stackHeaderStyles'

type Props = {
  navigation: any
  options: { title?: string }
  back?: { title?: string }
  theme: Theme
  right?: ReactNode
  rightMaxWidth?: ViewStyle['maxWidth']
  onBack?: () => void
}

export const StackHeaderComponent = ({ navigation, options, back, theme, right, rightMaxWidth, onBack }: Props) => (
  <View style={[styles.header, { backgroundColor: theme.colors.background }]}>
    {back ? (
      <TouchableRipple
        onPress={() => (onBack ? onBack() : navigation.goBack())}
        rippleColor={theme.colors.ripple}
        style={styles.backButton}>
        <Icon name="arrow-left" size={theme.metrics.fontSizes.h2} color={theme.colors.text} />
      </TouchableRipple>
    ) : (
      <View style={styles.leadingSpacer} />
    )}
    <Text
      numberOfLines={1}
      style={[styles.title, { fontSize: theme.metrics.fontSizes.h3, color: theme.colors.text }]}>
      {options.title}
    </Text>
    {!!right && (
      <View style={[styles.actions, { maxWidth: rightMaxWidth }]}>{right}</View>
    )}
  </View>
)
