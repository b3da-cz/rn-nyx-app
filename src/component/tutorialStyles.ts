import { StyleSheet } from 'react-native'

export const tutorialStyles = StyleSheet.create({
  screen: { flex: 1 },
  leftButtons: { alignItems: 'flex-end' },
  rightButtons: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    flexWrap: 'wrap',
  },
  samplePost: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 5,
  },
  samplePostText: { justifyContent: 'center' },
  actionListSpacer: { marginVertical: 10 },
})
