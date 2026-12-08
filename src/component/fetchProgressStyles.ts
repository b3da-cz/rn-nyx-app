import { StyleSheet } from 'react-native'

export const fetchProgressStyles = StyleSheet.create({
  fill: { flex: 1 },
  indicator: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    borderRadius: 0,
    overflow: 'hidden',
  },
  rowContent: { justifyContent: 'center' },
  label: { flex: 1 },
  networkBytes: { marginRight: 8 },
  regularText: { fontWeight: '400' },
  detail: { marginTop: 2 },
  bar: {
    height: 4,
    borderRadius: 0,
  },
})
