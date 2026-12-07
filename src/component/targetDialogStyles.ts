import { StyleSheet } from 'react-native'

export const targetDialogStyles = StyleSheet.create({
  dialog: { borderRadius: 4, marginHorizontal: 12, overflow: 'hidden' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
  },
  headerIcon: { marginRight: 10 },
  headerTitle: { flex: 1, fontWeight: 'bold' },
  iconButton: { padding: 4 },
  content: { paddingHorizontal: 2, paddingTop: 2, paddingBottom: 0 },
  actions: { paddingHorizontal: 8, paddingVertical: 4 },
  choice: { borderLeftWidth: 3 },
  choiceRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 0 },
  compactChoice: { paddingVertical: 9, paddingHorizontal: 10, marginBottom: 2 },
  sectionHeader: { height: 26, justifyContent: 'center', paddingHorizontal: 8, marginBottom: 2 },
  sectionTitle: { fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase' },
})
