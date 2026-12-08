import { StyleSheet } from 'react-native'

export const reminderTargetStyles = StyleSheet.create({
  dialog: { maxHeight: '85%' },
  nyxButton: { paddingVertical: 10, paddingHorizontal: 12, justifyContent: 'center', marginBottom: 4 },
  nyxIcon: { marginRight: 8 },
  nyxLabel: { color: '#FFFFFF', fontWeight: '700' },
  list: { maxHeight: 240 },
  listIcon: { marginRight: 10 },
  listLabel: { flex: 1 },
  listTitle: { fontWeight: 'bold' },
  listCount: { marginRight: 8 },
  empty: { padding: 14, borderRadius: 0, borderWidth: 0.5, marginBottom: 2, alignItems: 'center' },
  emptyIcon: { marginBottom: 6 },
  emptyTitle: { fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  emptyHint: { textAlign: 'center' },
})

export const customReminderListStyles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  postCount: { marginRight: 4 },
  deleteListButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
})
