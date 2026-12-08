import { StyleSheet } from 'react-native'

export const fileViewerStyles = StyleSheet.create({
  fill: { flex: 1 },
  searchNavigationButton: {
    width: 42,
    height: 42,
    borderRadius: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceLineButton: { borderRadius: 0 },
  sourceLine: {
    flexDirection: 'row',
    overflow: 'hidden',
  },
  lineNumber: { textAlign: 'right' },
  codeViewport: {
    flex: 1,
    overflow: 'hidden',
  },
})
