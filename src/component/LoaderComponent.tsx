import React from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import type { ViewStyle } from 'react-native'
import Icon from 'react-native-vector-icons/Feather'
import { Styling, Theme, useTheme } from '../lib'
import { loaderStyles as styles } from './loaderStyles'

type Props = {
  label?: string
  icon?: string
  theme?: Theme
  width?: ViewStyle['width']
  height?: ViewStyle['height']
  textAlign?: 'center' | 'auto' | 'left' | 'right' | 'justify' | undefined
  color?: string
  backgroundColor?: string
  fontSize?: number
  marginBottomSpinner?: number
  marginBottom?: number
  marginTop?: number
  borderColor?: string
  borderWidth?: number
}
export const LoaderComponent = ({
  label = '',
  icon = '',
  theme,
  width = '100%',
  height = '100%',
  textAlign = 'center',
  color,
  backgroundColor,
  fontSize,
  marginBottomSpinner = 0,
  marginBottom = 0,
  marginTop = 0,
  borderColor,
  borderWidth = 0,
}: Props) => {
  let th: any = { ...useTheme() }
  if (!th.metrics) {
    // we are inside Portal or outside Nav
    th = theme || console.error('loader outside nav without theme prop') //todo
  }
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = th
  return (
    <View
      style={[
        Styling.groups.flexCentered,
        styles.container,
        {
          width,
          height,
          backgroundColor: backgroundColor || colors.background,
          marginBottom,
          marginTop,
          borderColor,
          borderWidth,
        },
      ]}>
      <ActivityIndicator size="large" color={colors.primary} style={{ marginBottom: marginBottomSpinner }} />
      {(label?.length > 0 || icon?.length > 0) && (
        <Text
          style={[styles.label, { color, fontSize: fontSize || fontSizes.h2, textAlign, paddingHorizontal: blocks.medium }]}>
          {icon?.length > 0 && <Icon name={icon} size={fontSize || fontSizes.h2} color={color || colors.text} />}
          {` ${label}`}
        </Text>
      )}
    </View>
  )
}
