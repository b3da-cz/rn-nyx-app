import { StyleSheet } from 'react-native'

const CONTENT_PADDING = 5

export const postBodyStyles = StyleSheet.create({
  headerGap: { height: 5 },
  body: { position: 'relative' },
  markdownBody: { paddingHorizontal: CONTENT_PADDING },
  markdownText: { paddingRight: 35 },
  plainText: {
    paddingLeft: CONTENT_PADDING,
    paddingRight: CONTENT_PADDING,
    borderWidth: 0,
    borderColor: 'red',
  },
  plainTextWithToggle: { paddingRight: 36 },
  mediaBlock: { paddingHorizontal: CONTENT_PADDING, borderWidth: 0, borderColor: 'blue' },
  regularWeight: { fontWeight: 'normal' },
  boldText: { fontWeight: 'bold' },
  uprightText: { fontStyle: 'normal' },
  italicText: { fontStyle: 'italic' },
  spoilerScrollArea: { paddingLeft: 5, paddingRight: 5 },
  adMetadataRow: { flexDirection: 'row', justifyContent: 'space-between' },
  adMetadataValue: { textAlign: 'right' },
  diceRollLabel: { textAlign: 'center' },
  formatToggle: {
    position: 'absolute',
    top: 0,
    right: 4,
    zIndex: 2,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
})
