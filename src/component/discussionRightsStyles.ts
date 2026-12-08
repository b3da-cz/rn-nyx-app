import { StyleSheet } from 'react-native'

export const RIGHTS_COLUMN_WIDTH = 28
export const RIGHTS_DAYS_COLUMN_WIDTH = 36
export const RIGHTS_INPUT_HEIGHT = 42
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
  textInput: {
    height: RIGHTS_INPUT_HEIGHT,
    backgroundColor: 'inherit',
    borderRadius: 0,
  },
  logDate: { flexShrink: 0 },
  dialogScrollArea: {
    paddingHorizontal: 5,
    borderRadius: 0,
  },
  dialogScrollContent: { marginVertical: 5 },
  removeLabel: { fontWeight: 'normal' },
  daysRow: {
    borderColor: 'transparent',
    borderRadius: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  daysControls: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  daysInput: {
    width: 84,
    textAlign: 'center',
  },
  addUserHeading: { justifyContent: 'center' },
  addUserResults: { maxHeight: 360 },
  addUserInput: { marginBottom: 3 },
})
