import { StyleSheet } from 'react-native'

const controlSize = 44

export const searchKindSwitchStyles = StyleSheet.create({
  bar: { minHeight: controlSize, borderLeftWidth: 3 },
  tabRow: { flexDirection: 'row', minHeight: controlSize },
  tab: { flex: 1, minHeight: controlSize, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { textAlign: 'center' },
  menuRow: { flexDirection: 'row', alignItems: 'center', minHeight: controlSize },
  menuLabel: { flex: 1, fontWeight: '700' },
  menuButton: { minHeight: controlSize, minWidth: controlSize, alignItems: 'center', justifyContent: 'center' },
  measurement: { position: 'absolute', opacity: 0, left: 0, top: 0 },
  measuredLabel: { alignSelf: 'flex-start', fontWeight: '700' },
})

export const readFilterButtonStyles = StyleSheet.create({
  button: { position: 'absolute', margin: 16, right: 0, top: 0, opacity: 0.75 },
})
