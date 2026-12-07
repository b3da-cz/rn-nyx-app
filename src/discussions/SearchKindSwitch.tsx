import React, { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Menu, Text, TouchableRipple } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import { SEARCH_KINDS, type SearchKind } from '../lib/search'
import type { Theme } from '../lib/Theme'
import { t } from '../lib/Strings'

const controlSize = 44

export const kindLabel = (kind: SearchKind) => t(kind === 'events' ? 'events.title' : kind)

export const SearchKindSwitch = ({
  kind,
  theme,
  onChange,
}: {
  kind: SearchKind
  theme: Theme
  onChange: (kind: SearchKind) => void
}) => {
  const [rowWidth, setRowWidth] = useState(0)
  const [widths, setWidths] = useState<Record<string, number>>({})
  const [menu, setMenu] = useState(false)
  const pad = theme.metrics.blocks.small * 2
  const measured = SEARCH_KINDS.every(key => (widths[key] || 0) > 0)
  const needed =
    SEARCH_KINDS.reduce((sum, key) => sum + (widths[key] || 0) + pad, 0) + Math.max(0, SEARCH_KINDS.length - 1)
  const fits = measured && rowWidth > 0 && needed <= rowWidth
  const barColors = {
    backgroundColor: theme.colors.row,
    borderLeftColor: theme.colors.primary,
  }
  return (
    <View onLayout={event => setRowWidth(event.nativeEvent.layout.width)} style={[styles.bar, barColors]}>
      {fits ? (
        <View style={styles.tabRow}>
          {SEARCH_KINDS.map((key, index) => {
            const selected = key === kind
            return (
              <TouchableRipple
                key={key}
                rippleColor={theme.colors.ripple}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => !selected && onChange(key)}
                style={[
                  styles.tab,
                  {
                    paddingHorizontal: theme.metrics.blocks.small,
                    backgroundColor: selected ? theme.colors.card : theme.colors.transparent,
                    borderRightWidth: index < SEARCH_KINDS.length - 1 ? 1 : 0,
                    borderRightColor: theme.colors.border,
                  },
                ]}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.tabLabel,
                    {
                      color: selected ? theme.colors.text : theme.colors.faded,
                      fontSize: theme.metrics.fontSizes.small,
                      fontWeight: selected ? '700' : '400',
                    },
                  ]}>
                  {kindLabel(key)}
                </Text>
              </TouchableRipple>
            )
          })}
        </View>
      ) : measured ? (
        <View style={styles.menuRow}>
          <Text
            numberOfLines={1}
            style={[
              styles.menuLabel,
              { paddingHorizontal: theme.metrics.blocks.medium, color: theme.colors.text, fontSize: theme.metrics.fontSizes.p },
            ]}>
            {kindLabel(kind)}
          </Text>
          <Menu
            visible={menu}
            onDismiss={() => setMenu(false)}
            anchor={
              <TouchableRipple
                rippleColor={theme.colors.ripple}
                accessibilityRole="button"
                onPress={() => setMenu(true)}
                style={styles.menuButton}>
                <Icon name="chevron-down" size={theme.metrics.fontSizes.p} color={theme.colors.text} />
              </TouchableRipple>
            }>
            {SEARCH_KINDS.map(key => (
              <Menu.Item
                key={key}
                title={kindLabel(key)}
                onPress={() => {
                  setMenu(false)
                  if (key !== kind) {
                    onChange(key)
                  }
                }}
              />
            ))}
          </Menu>
        </View>
      ) : null}
      <View pointerEvents="none" style={styles.measurement}>
        {SEARCH_KINDS.map(key => (
          <Text
            key={key}
            onLayout={event => {
              const width = event.nativeEvent.layout.width
              setWidths(prev => (prev[key] === width ? prev : { ...prev, [key]: width }))
            }}
            style={[styles.measuredLabel, { fontSize: theme.metrics.fontSizes.small }]}>
            {kindLabel(key)}
          </Text>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { minHeight: controlSize, borderLeftWidth: 3 },
  tabRow: { flexDirection: 'row', minHeight: controlSize },
  tab: { flex: 1, minHeight: controlSize, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { textAlign: 'center' },
  menuRow: { flexDirection: 'row', alignItems: 'center', minHeight: controlSize },
  menuLabel: { flex: 1, fontWeight: '700' },
  menuButton: { minHeight: controlSize, minWidth: controlSize, alignItems: 'center', justifyContent: 'center' },
  measurement: { position: 'absolute', opacity: 0, left: 0, top: 0 },
  measuredLabel: { alignSelf: 'flex-start', fontWeight: '700' },
})
