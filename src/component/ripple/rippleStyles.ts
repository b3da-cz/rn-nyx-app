import { StyleSheet } from 'react-native'

export const rippleStyles = StyleSheet.create({
  selectRows: { flexDirection: 'row', flexWrap: 'wrap' },
  selectRow: { flexGrow: 1, flexShrink: 1, maxWidth: '100%', marginBottom: 0 },
  circle: { position: 'absolute', top: 0, left: 0 },
  clip: { overflow: 'hidden' },
})
