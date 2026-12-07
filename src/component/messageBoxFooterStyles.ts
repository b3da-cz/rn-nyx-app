import { StyleSheet } from 'react-native'

export const MESSAGE_BOX_FOOTER_HEIGHT = 40

const footerRow = { flexDirection: 'row', alignItems: 'center', height: MESSAGE_BOX_FOOTER_HEIGHT } as const

export const messageBoxFooterStyles = StyleSheet.create({
  actions: {
    flexDirection: 'column',
    alignItems: 'stretch',
    justifyContent: 'center',
    padding: 0,
    paddingTop: 0,
    paddingBottom: 0,
    margin: 0,
    marginBottom: 0,
    overflow: 'hidden',
  },
  details: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 5,
  },
  imageOptions: { alignItems: 'center' },
  toolbar: { ...footerRow, justifyContent: 'space-between', width: '100%', overflow: 'hidden' },
  attachmentActions: { ...footerRow, gap: 8 },
  issueLabel: footerRow,
  divider: { height: '70%', width: 1, marginHorizontal: 6, borderLeftWidth: 1 },
  formattingActions: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    flexWrap: 'nowrap',
    gap: 8,
  },
  sendAction: { flexDirection: 'row', alignItems: 'center', marginLeft: 8 },
  iconButton: { margin: 0 },
})
