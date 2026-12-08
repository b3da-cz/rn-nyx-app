import { StyleSheet } from 'react-native'

export const pollStyles = StyleSheet.create({
  boldText: { fontWeight: 'bold' },
  italicText: { fontStyle: 'italic' },
  choice: {
    borderWidth: 1,
    borderRadius: 0,
  },
  choiceRow: {
    flexDirection: 'row',
    minHeight: 48,
  },
  choiceContent: { flex: 1 },
})
