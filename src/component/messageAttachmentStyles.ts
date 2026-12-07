import { StyleSheet } from 'react-native'

const EMBED_CONTROL_SIZE = 28

export const messageAttachmentStyles = StyleSheet.create({
  fileColumn: { flex: 1, minWidth: 0 },
  fileRow: { flexDirection: 'row', alignItems: 'center' },
  thumbnail: { width: 25, height: 25 },
  embedIndicator: { width: EMBED_CONTROL_SIZE },
  embedButton: { margin: 0, width: EMBED_CONTROL_SIZE, height: EMBED_CONTROL_SIZE },
  uploadIndicator: { marginRight: 12 },
  addButtonContainer: { position: 'relative' },
  addButton: { margin: 0 },
  count: { position: 'absolute', top: 0, right: 0, zIndex: 2, elevation: 3, fontSize: 11, lineHeight: 20 },
})
