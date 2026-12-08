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

export const shareTargetStyles = StyleSheet.create({
  target: { padding: 12, marginBottom: 8 },
  targetIcon: { marginRight: 12 },
  targetText: { flex: 1 },
  targetTitle: { fontWeight: 'bold' },
  targetDescription: { marginTop: 2 },
})

export const shareClubPickerStyles = StyleSheet.create({
  sectionTitle: { color: '#fff' },
  clubRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  clubName: { flex: 1 },
  unreadCount: { marginLeft: 8 },
  searchRow: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 2, paddingHorizontal: 8 },
  searchInput: { flex: 1, height: 38, paddingHorizontal: 8 },
  list: { maxHeight: 320 },
  listContent: { marginTop: 3 },
  loading: { marginVertical: 16 },
  noClubs: { textAlign: 'center', marginVertical: 20 },
})
