import React from 'react'
import { PixelRatio, StyleSheet, Text, View } from 'react-native'
import { TouchableRipple } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'
import { Styling, useTheme } from '../lib'

type Props = {
  title: string
  icon?: string
  iconColor?: string
  iconFamily?: 'feather' | 'material-community'
  backgroundColor?: string
  isPressable?: boolean
  onPress?: Function
  onIconPress?: Function
  trailing?: React.ReactNode
}
export const SectionHeaderComponent = React.memo(({
  title,
  icon,
  iconColor,
  iconFamily = 'feather',
  backgroundColor,
  isPressable,
  onPress,
  onIconPress,
  trailing,
}: Props) => {
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = useTheme()
  const color = iconColor || colors.text
  // Bake the system scale into the size. A fixed row measures shorter than the
  // scaled glyphs, so the title was clipped even with minHeight.
  const fontScale = PixelRatio.getFontScale() || 1
  const titleSize = fontSizes.p * fontScale
  const titleLine = Math.ceil(titleSize * 1.35)
  const rowHeight = Math.max(blocks.rowDiscussion, titleLine + blocks.medium)
  const communityIcon = icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']
  const iconNode =
    icon && icon.length > 0 ? (
      iconFamily === 'material-community' ? (
        <MaterialCommunityIcons name={communityIcon} size={fontSizes.p} color={color} />
      ) : (
        <Icon name={icon} size={fontSizes.p} color={color} />
      )
    ) : null
  const hasIconAction = !!(iconNode && onIconPress)
  const pressHeader = () => (typeof onPress === 'function' ? onPress() : null)
  return (
    <View
      style={[
        styles.header,
        { backgroundColor: backgroundColor || colors.tertiary, marginBottom: blocks.small, minHeight: rowHeight },
      ]}>
      <View style={[Styling.groups.flexRowSpbCentered, styles.row, { minHeight: rowHeight }]}>
        <TouchableRipple
          disabled={!isPressable}
          rippleColor={colors.ripple}
          style={styles.fill}
          onPress={pressHeader}>
          <View
            style={[
              Styling.groups.flexRowSpbCentered,
              styles.fill,
              {
                minHeight: rowHeight,
                paddingLeft: blocks.medium,
                paddingRight: hasIconAction ? 0 : blocks.medium,
              },
            ]}>
            <Text
              numberOfLines={1}
              allowFontScaling={false}
              style={[styles.fill, { fontSize: titleSize, lineHeight: titleLine, color: colors.text }]}>
              {title}
            </Text>
            {trailing ? (
              <View style={[styles.trailing, { marginLeft: blocks.small }]}>{trailing}</View>
            ) : null}
            {!hasIconAction && iconNode}
          </View>
        </TouchableRipple>
        {hasIconAction && (
          <TouchableRipple
            rippleColor={colors.ripple}
            style={[styles.iconAction, { minHeight: rowHeight, paddingRight: blocks.medium }]}
            onPress={() => onIconPress()}>
            <View>{iconNode}</View>
          </TouchableRipple>
        )}
      </View>
    </View>
  )
})

const styles = StyleSheet.create({
  header: { width: '100%' },
  row: { alignItems: 'stretch' },
  fill: { flex: 1 },
  trailing: { flexShrink: 0, justifyContent: 'center' },
  iconAction: { paddingLeft: 10, justifyContent: 'center' },
})
