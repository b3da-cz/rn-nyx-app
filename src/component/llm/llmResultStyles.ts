import { StyleSheet } from 'react-native'

export const llmResultStyles = StyleSheet.create({
  actionRow: { flexDirection: 'row' },
  expiryBadge: {
    borderWidth: 1,
    borderRadius: 0,
    paddingHorizontal: 6,
    paddingVertical: 1,
    marginRight: 6,
  },
})

export const reasoningSheetStyles = StyleSheet.create({
  root: { flex: 1 },
  container: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { backgroundColor: '#00000066' },
  panel: {
    width: '100%',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: 'hidden',
    zIndex: 2,
    elevation: 8,
  },
  handleArea: { alignItems: 'center', paddingTop: 10, paddingBottom: 8 },
  handle: { width: 36, height: 4, borderRadius: 2 },
  scroll: { flex: 1, minHeight: 0 },
})
