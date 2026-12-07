import React from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { Text } from 'react-native-paper'
import { useTheme } from '../lib/Theme'
import { FormRowSelectComponent } from './FormRowSelectComponent'

type Props = {
  label: string
  value?: string
  options: Array<{ value: string; label?: string; disabled?: boolean }>
  onSelect: (value: string) => void
  rowHeight?: number
  style?: StyleProp<ViewStyle>
}

export function SettingsSelectRow({ label, value, options, onSelect, rowHeight, style }: Props) {
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = useTheme()
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: 0,
          marginBottom: blocks.small,
          height: rowHeight,
          paddingHorizontal: blocks.medium,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        style,
      ]}>
      <Text
        numberOfLines={2}
        style={{ flex: 1, color: colors.text, fontSize: fontSizes.p, paddingRight: blocks.medium }}>
        {label}
      </Text>
      <FormRowSelectComponent value={value} options={options} onSelect={onSelect} />
    </View>
  )
}
