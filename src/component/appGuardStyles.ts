import { StyleSheet } from 'react-native'

export const appGuardStyles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10000,
    elevation: 10000,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unlockContent: { alignItems: 'center' },
})
