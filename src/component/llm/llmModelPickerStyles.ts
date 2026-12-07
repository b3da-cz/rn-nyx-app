import { StyleSheet } from 'react-native'

const SEARCH_HEIGHT = 42

export const llmModelPickerStyles = StyleSheet.create({
  reloadIndicator: { width: 48 },
  searchRow: { flexDirection: 'row', alignItems: 'center', height: SEARCH_HEIGHT },
  searchInput: { flex: 1, height: SEARCH_HEIGHT },
  category: { minHeight: 34, justifyContent: 'center' },
  categoryIcon: { marginRight: 4 },
  modelList: { paddingBottom: 40 },
  loadingIndicator: { marginTop: 40 },
  emptyMessage: { textAlign: 'center' },
  modelRow: { borderLeftWidth: 3 },
  modelName: { flex: 1 },
  modelQuota: { fontWeight: '400' },
  modelDetail: { marginTop: 2 },
})
