import { StyleSheet } from 'react-native'

export const filterFormStyles = StyleSheet.create({
  input: { marginBottom: 3, height: 42 },
})

export const discussionFilterBarStyles = StyleSheet.create({
  panel: { top: 0, right: 0, zIndex: 1, width: '100%' },
  backButton: { marginLeft: 10 },
  title: { maxWidth: '70%', marginRight: 'auto' },
  searchIcon: { marginRight: 10 },
  row: { flexDirection: 'row' },
  inputColumn: { width: '50%' },
  inputBackground: { backgroundColor: 'inherit' },
  userResults: { maxHeight: '55%' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  ratingInput: { textAlign: 'center' },
})

export const ratingFilterBarStyles = StyleSheet.create({
  anchor: { position: 'absolute', top: 0, right: 0, zIndex: 1 },
  expanded: { height: 50, width: '100%' },
  collapsed: { margin: 16, width: 42, height: 42, borderRadius: 25, opacity: 0.75 },
  controls: { flexDirection: 'row' },
})

export const filterSettingsDialogStyles = StyleSheet.create({
  container: { position: 'absolute', right: 0 },
  phraseInput: { width: '85%' },
  sectionLabel: { marginBottom: 5 },
})
