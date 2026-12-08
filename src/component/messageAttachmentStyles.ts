import { StyleSheet } from 'react-native'

const EMBED_CONTROL_SIZE = 28
const THUMBNAIL_RADIUS = 2

export const messageAttachmentStyles = StyleSheet.create({
  fileColumn: { flex: 1, minWidth: 0 },
  fileRow: { flexDirection: 'row', alignItems: 'center' },
  thumbnail: { width: 25, height: 25 },
  embedIndicator: { width: EMBED_CONTROL_SIZE },
  embedButton: { margin: 0, width: EMBED_CONTROL_SIZE, height: EMBED_CONTROL_SIZE },
  uploadIndicator: { marginRight: 12 },
  addButtonContainer: { position: 'relative' },
  count: { position: 'absolute', top: 0, right: 0, zIndex: 2, elevation: 3, fontSize: 11, lineHeight: 20 },
})

export const sharePreviewStyles = StyleSheet.create({
  preview: { borderLeftWidth: 3, borderRadius: 0, padding: 10, marginBottom: 12 },
  fileIcon: { marginRight: 10 },
  thumbnailFrame: { position: 'relative' },
  thumbnail: { width: 48, height: 48, borderRadius: THUMBNAIL_RADIUS },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: THUMBNAIL_RADIUS,
  },
  fileDetails: { flex: 1 },
  fileName: { fontWeight: 'bold', fontSize: 13 },
  fileSize: { fontSize: 11, marginTop: 2 },
  sharedText: { fontSize: 13, lineHeight: 18 },
})
