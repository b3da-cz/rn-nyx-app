import { StyleSheet } from 'react-native'

export const messageBoxDialogStyles = StyleSheet.create({
  dialog: {
    marginLeft: 5,
    marginRight: 5,
    marginTop: 5,
    marginBottom: 0,
    marginVertical: 0,
    paddingBottom: 0,
    overflow: 'hidden',
    zIndex: 1,
  },
  aboveKeyboard: {
    position: 'absolute',
    left: 5,
    right: 5,
    marginTop: 0,
    marginBottom: 0,
    marginHorizontal: 0,
    zIndex: 1,
  },
  scrollArea: {
    paddingLeft: 5,
    paddingRight: 5,
    paddingTop: 5,
    paddingBottom: 0,
    flexGrow: 0,
  },
  singleLineInput: {
    marginBottom: -2,
    zIndex: 1,
    height: 42,
  },
  messageInput: {
    paddingBottom: 0,
    marginBottom: 0,
  },
  openButton: {
    position: 'absolute',
    margin: 16,
    right: 0,
  },
})
