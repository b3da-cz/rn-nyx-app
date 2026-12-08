import { StyleSheet } from 'react-native'

export const HEADER_HEIGHT = 50
export const SEARCH_GAP = 20
export const SEARCH_INPUT_HEIGHT = 42

export const eventsFilterBarStyles = StyleSheet.create({
  pane: { top: 0, left: 0, right: 0, zIndex: 2, overflow: 'hidden' },
  card: { width: '100%' },
  clipped: { overflow: 'hidden' },
  header: { height: HEADER_HEIGHT },
  scroll: { flex: 1 },
  filterFields: { paddingTop: SEARCH_GAP },
  searchInput: { height: SEARCH_INPUT_HEIGHT, backgroundColor: 'inherit' },
  actions: { flexDirection: 'row', flexShrink: 0 },
  monthTitleRow: { justifyContent: 'center', paddingHorizontal: 12 },
  monthTitle: { includeFontPadding: false },
  weekdays: { flexDirection: 'row', alignItems: 'center' },
  weekdayLabel: { textAlign: 'center', includeFontPadding: false },
  dayGrid: { flexDirection: 'row', flexWrap: 'wrap' },
})
