import { StyleSheet } from 'react-native'

const QUOTA_BAR_HEIGHT = 3

export const llmLumoQuotaStyles = StyleSheet.create({
  row: { paddingTop: 8, paddingBottom: 8 },
  summary: { flexDirection: 'row', alignItems: 'center' },
  label: { flex: 1 },
  count: { fontWeight: '700' },
  percent: { width: 44, textAlign: 'right' },
  track: { height: QUOTA_BAR_HEIGHT, marginTop: 6 },
  fill: { height: QUOTA_BAR_HEIGHT },
})
