import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native'
import type { Theme } from '../lib/Theme'

export const cacheDeleteConfirmationColor = '#DC2626'

export const settingsStyles = StyleSheet.create({
  screen: { height: '100%' },
  sectionHeader: { borderRadius: 0, justifyContent: 'center' },
  sectionHeaderContent: { flexDirection: 'row', alignItems: 'center' },
  sectionTitle: { flex: 1, fontWeight: '700' },
  cacheDeleteButton: { borderRadius: 0, alignSelf: 'center' },
  cacheModal: { flex: 1 },
  cacheModalHeader: { flexDirection: 'row', alignItems: 'center', height: 50 },
  cacheModalBackButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  cacheClubList: { flex: 1 },
  cacheLimitInput: { width: 72 },
  cacheDeleteConfirmation: { color: cacheDeleteConfirmationColor },
  modelDetails: { flex: 1, paddingRight: 8 },
  modelName: { fontWeight: '600', marginTop: 2 },
  refreshModelsButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 0, marginLeft: 8 },
  refreshModelsLabel: { fontWeight: 'bold' },
  llmErrorIcon: { marginRight: 8 },
  llmErrorText: { flex: 1 },
  systemPromptHint: { marginTop: 2 },
})

export const themeViewStyles = StyleSheet.create({
  pickerRow: { flexDirection: 'row' },
  themeColumn: { width: '33.333%' },
  colorGroup: { marginTop: 10 },
  colorColumn: { width: '20%' },
  exportButton: { position: 'absolute', margin: 16, right: 0 },
  bottomInset: { position: 'absolute', left: 0, right: 0 },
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

export function getSettingsCacheStyles(theme: Theme, rowHeight: number) {
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = theme
  const card = {
    backgroundColor: colors.surface,
    marginBottom: blocks.small,
    paddingHorizontal: blocks.medium,
  }
  const row = { flexDirection: 'row', alignItems: 'center' } satisfies ViewStyle
  const cardRow = { ...card, ...row, borderRadius: 0 }
  const title = { color: colors.text, fontSize: fontSizes.p }
  const caption = { color: colors.faded, fontSize: fontSizes.small }

  return {
    feedRow: { ...cardRow, minHeight: rowHeight },
    feedLabel: { ...title, flex: 1 },
    count: { ...caption, marginRight: 8 },
    summary: { ...cardRow, paddingVertical: blocks.small },
    summaryText: { flex: 1, paddingRight: blocks.medium },
    title,
    summaryCaption: { ...caption, marginTop: 4 },
    clubsButton: { ...card, borderRadius: 0, minHeight: rowHeight, justifyContent: 'center' },
    clubsButtonContent: { ...row, minHeight: rowHeight },
    emptyList: { color: colors.faded, fontSize: fontSizes.p, paddingHorizontal: blocks.medium },
    clubRow: { ...card, paddingVertical: blocks.small, borderLeftWidth: 3 },
    clubCaption: { ...caption, marginTop: 2 },
  } satisfies Record<string, ViewStyle | TextStyle>
}
