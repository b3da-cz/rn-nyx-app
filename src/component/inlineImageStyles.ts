import { StyleSheet } from 'react-native'

export const inlineImageStyles = StyleSheet.create({
  frame: { overflow: 'hidden' },
  sizeLabel: {
    position: 'absolute',
    top: 6,
    right: 8,
  },
  image: { backgroundColor: 'transparent' },
  loader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
})
