import { StyleSheet } from 'react-native'

export const doubleTapDeleteButtonStyles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1,
  },
  flatButton: { borderWidth: 0 },
  text: {
    fontSize: 11,
    marginLeft: 4,
    fontWeight: '600',
  },
  labelBox: {
    justifyContent: 'center',
  },
  hiddenLabel: { opacity: 0 },
  labelOverlay: {
    position: 'absolute',
    left: 0,
  },
})
