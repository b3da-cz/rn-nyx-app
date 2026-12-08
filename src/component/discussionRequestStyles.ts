import { StyleSheet } from 'react-native'

export const discussionRequestStyles = StyleSheet.create({
  label: { fontWeight: 'bold' },
  fieldContent: { marginTop: 3 },
  voteActions: { flexDirection: 'row' },
  voteButton: {
    flex: 1,
    borderRadius: 0,
  },
  voteButtonLabel: { textAlign: 'center' },
})
