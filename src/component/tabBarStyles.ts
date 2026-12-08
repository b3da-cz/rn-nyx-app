import { StyleSheet } from 'react-native'

export const UNREAD_BADGE_SIZE = 15

export const tabBarStyles = StyleSheet.create({
  backdrop: { backgroundColor: '#000' },
  pressArea: { flex: 1, width: '100%' },
  alignBottom: { justifyContent: 'flex-end' },
  alignTop: { justifyContent: 'flex-start' },
  card: {
    width: '100%',
    maxHeight: '82%',
    zIndex: 1,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
  },
  cardBottom: { borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  cardTop: { borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  cardInner: {
    overflow: 'hidden',
    flexShrink: 1,
  },
  handleArea: { height: 28, alignItems: 'center', justifyContent: 'center' },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#888',
    opacity: 0.6,
  },
  cardScroll: { flexGrow: 0, flexShrink: 1 },
  cardContent: { paddingVertical: 6 },
  row: {
    justifyContent: 'center',
    borderLeftWidth: 3,
  },
  rowInner: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15 },
  rowIcon: { width: 34, alignItems: 'flex-start', justifyContent: 'center' },
  rowLabel: { flex: 1, marginLeft: 2, includeFontPadding: false },
  unreadBadge: {
    position: 'absolute',
    top: -10,
    right: -10,
    fontSize: 9,
    lineHeight: UNREAD_BADGE_SIZE,
  },
})
