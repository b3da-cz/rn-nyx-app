import { StyleSheet } from 'react-native'

export const llmCardStyles = StyleSheet.create({
  header: { borderLeftWidth: 3 },
  title: { flex: 1 },
  details: { marginTop: 2 },
  historyActions: { flex: 1, flexDirection: 'row' },
  taskActions: { flexDirection: 'row' },
})

export const llmLibraryStyles = StyleSheet.create({
  screen: { flex: 1 },
  listContent: { paddingBottom: 30 },
  emptyMessage: { textAlign: 'center' },
  footer: { alignItems: 'center' },
  clearLabel: { fontWeight: '400' },
})
