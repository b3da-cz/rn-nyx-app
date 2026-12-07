import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native'
import type { Theme } from '../lib/Theme'

export const settingsStyles = StyleSheet.create({
  screen: { height: '100%' },
  sectionHeader: { borderRadius: 0, justifyContent: 'center' },
  sectionHeaderContent: { flexDirection: 'row', alignItems: 'center' },
  sectionTitle: { flex: 1, fontWeight: '700' },
  cacheDeleteButton: { borderRadius: 0, alignSelf: 'center' },
  modelDetails: { flex: 1, paddingRight: 8 },
  modelName: { fontWeight: '600', marginTop: 2 },
  refreshModelsButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 0, marginLeft: 8 },
})

export function getSettingsRowStyles(theme: Theme, rowHeight: number) {
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = theme
  const row: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    height: rowHeight,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderRadius: 0,
    marginBottom: blocks.small,
    paddingHorizontal: blocks.medium,
  }
  const text = { color: colors.text, fontSize: fontSizes.p }

  return {
    row,
    actionRow: { ...row, justifyContent: 'space-between' },
    label: { ...text, flex: 1 },
    numberInput: { ...text, width: 90, textAlign: 'right', paddingVertical: 8 },
    credentialInput: { ...text, flex: 1, paddingVertical: 8 },
    modelCaption: { color: colors.faded, fontSize: fontSizes.small - 1 },
  } satisfies Record<string, ViewStyle | TextStyle>
}
