import { StyleSheet } from 'react-native'

export const RIGHTS_COLUMN_WIDTH = 28
export const RIGHTS_DAYS_COLUMN_WIDTH = 36
const HEADER_HEIGHT = 78

export const discussionRightsStyles = StyleSheet.create({
  fill: { flex: 1 },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  squareCorners: { borderRadius: 0 },
  daysCell: {
    width: RIGHTS_DAYS_COLUMN_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionCell: {
    width: RIGHTS_COLUMN_WIDTH,
    borderWidth: 0,
    borderRadius: 0,
  },
  addButton: {
    position: 'absolute',
    right: 16,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  verticalHeader: {
    height: HEADER_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verticalHeaderLabel: {
    width: HEADER_HEIGHT,
    textAlign: 'center',
    transform: [{ rotate: '-90deg' }],
  },
  searchInput: {
    height: 42,
    backgroundColor: 'inherit',
    borderRadius: 0,
  },
  logDate: { flexShrink: 0 },
})
