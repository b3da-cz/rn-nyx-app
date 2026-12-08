import { StyleSheet } from 'react-native'

export const sectionHeaderStyles = StyleSheet.create({
  header: { width: '100%' },
  row: { alignItems: 'stretch' },
  fill: { flex: 1 },
  trailing: { flexShrink: 0, justifyContent: 'center' },
  iconAction: { paddingLeft: 10, justifyContent: 'center' },
})

export const discussionRowStyles = StyleSheet.create({
  row: { borderLeftWidth: 3 },
})
