import { StyleSheet } from 'react-native'

const HEADER_HEIGHT = 50

export const stackHeaderStyles = StyleSheet.create({
  header: {
    height: HEADER_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: HEADER_HEIGHT,
    height: HEADER_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leadingSpacer: { width: 12 },
  title: {
    flex: 1,
    marginRight: 12,
  },
  actions: {
    marginRight: 8,
    flexShrink: 1,
    justifyContent: 'center',
  },
})
