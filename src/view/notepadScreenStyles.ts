import { StyleSheet } from 'react-native'

export const notepadScreenStyles = StyleSheet.create({
  scrollContent: { paddingBottom: 88 },
  entryRow: { borderLeftWidth: 3 },
  entryDate: {
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  visibilityColumn: { alignItems: 'center' },
  visibilityIcon: { opacity: 0.9 },
  sourceFooter: { borderTopWidth: 1 },
  createButton: {
    position: 'absolute',
    right: 16,
  },
  entryMetadata: { textAlign: 'right' },
  entryLoading: { margin: 24 },
})
