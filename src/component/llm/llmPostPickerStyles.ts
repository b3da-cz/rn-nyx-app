import { StyleSheet } from 'react-native'

export const POST_PICK_ROW_HEIGHT = 32
export const POST_PICK_HEADER_HEIGHT = 28
export const postPickAvatar = { width: 18, height: 22, marginRight: 8 }

const authorContent = { flexDirection: 'row', alignItems: 'center' } as const

export const llmPostPickerStyles = StyleSheet.create({
  fill: { flex: 1 },
  toolbar: { flexDirection: 'row', alignItems: 'center', minHeight: 50 },
  count: { flex: 1, textAlign: 'center' },
  sectionHeader: { height: POST_PICK_HEADER_HEIGHT, justifyContent: 'center' },
})

export const postPickRowStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', height: POST_PICK_ROW_HEIGHT, borderBottomWidth: 1 },
  placeholderButton: { flex: 1, height: POST_PICK_ROW_HEIGHT },
  placeholderContent: { ...authorContent, height: POST_PICK_ROW_HEIGHT },
  authorButton: { flexShrink: 1, maxWidth: '55%', height: POST_PICK_ROW_HEIGHT, justifyContent: 'center' },
  authorContent,
  authorLabel: { flexShrink: 1 },
  excerptButton: { flex: 1, minWidth: 0, height: POST_PICK_ROW_HEIGHT, justifyContent: 'center' },
  timeButton: { flexShrink: 0, height: POST_PICK_ROW_HEIGHT, justifyContent: 'center' },
  selectionButton: {
    width: 36,
    height: POST_PICK_ROW_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
})

export const llmPostPreviewStyles = StyleSheet.create({
  overlay: { zIndex: 8, justifyContent: 'center' },
  panel: { borderWidth: 1 },
})
