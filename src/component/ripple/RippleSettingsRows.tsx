import React from 'react'
import { StyleSheet, View, useWindowDimensions } from 'react-native'
import { t } from '../../lib/Strings'
import { useTheme } from '../../lib/Theme'
import { normalizeRippleOpacity, normalizeRippleSpeed, rippleOpacityOptions, rippleSpeeds } from '../../settings/rippleSettings'
import { useAppDispatch, useAppSelector } from '../../store/hooks'
import { selectSettings } from '../../store/settings'
import { saveSettings } from '../../store/settingsActions'
import { FormRowToggleComponent } from '../FormRowToggleComponent'
import { SettingsSelectRow } from '../SettingsSelectRow'

export function RippleSettingsRows() {
  const { isImageRippleEnabled, rippleSpeed, rippleOpacity } = useAppSelector(selectSettings)
  const dispatch = useAppDispatch()
  const { metrics: { blocks, fontSizes } } = useTheme()
  const { fontScale } = useWindowDimensions()
  const rowHeight = Math.max(36, blocks.rowDiscussion)
  // Allow two lines for the label and reserve space for the dropdown button.
  const columnWidth = Math.ceil((fontSizes.p * 6 + 56) * fontScale + 32 + blocks.medium * 3)
  const selectRowStyle = [styles.selectRow, { flexBasis: columnWidth, minHeight: rowHeight }]

  return (
    <>
      <FormRowToggleComponent
        card rowHeight={rowHeight} label={t('ripple.images')} value={isImageRippleEnabled}
        onChange={enabled => dispatch(saveSettings({ isImageRippleEnabled: enabled }))}
      />
      <View style={[styles.selectRows, { gap: blocks.small }]}>
        <SettingsSelectRow
          style={selectRowStyle} label={t('ripple.speed')} value={t(`ripple.${rippleSpeed}`)}
          options={rippleSpeeds.map(value => ({ value, label: t(`ripple.${value}`) }))}
          onSelect={value => dispatch(saveSettings({ rippleSpeed: normalizeRippleSpeed(value) }))}
        />
        <SettingsSelectRow
          style={selectRowStyle} label={t('ripple.opacity')}
          value={rippleOpacity == null ? t('ripple.default') : `${rippleOpacity} %`}
          options={[
            { value: 'default', label: t('ripple.default') },
            ...rippleOpacityOptions.map(opacity => ({ value: String(opacity), label: `${opacity} %` })),
          ]}
          onSelect={value => dispatch(saveSettings({ rippleOpacity: normalizeRippleOpacity(Number(value)) }))}
        />
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  selectRows: { flexDirection: 'row', flexWrap: 'wrap' },
  selectRow: { flexGrow: 1, flexShrink: 1, maxWidth: '100%', marginBottom: 0 },
})
