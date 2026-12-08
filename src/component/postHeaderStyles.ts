import { StyleSheet } from 'react-native'

export const postHeaderStyles = StyleSheet.create({
  header: {
    paddingHorizontal: 3,
    paddingVertical: 3,
    borderLeftWidth: 3,
  },
  author: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  actionRow: { flexDirection: 'row' },
  actionOverlay: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
})
