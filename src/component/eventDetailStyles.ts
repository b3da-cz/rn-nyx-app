import { StyleSheet } from 'react-native'

export const EVENT_DETAIL_ICON_WIDTH = 32
export const EVENT_DETAIL_ICON_HEIGHT = 40

export const eventDetailStyles = StyleSheet.create({
  summaryRow: { borderLeftWidth: 3 },
  host: { flex: 1 },
  schedule: {
    flex: 1,
    alignItems: 'flex-end',
  },
  scheduleLabel: { textAlign: 'right' },
  attendeeCount: {
    width: EVENT_DETAIL_ICON_WIDTH,
    height: EVENT_DETAIL_ICON_HEIGHT,
    borderRadius: 4,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attendanceLabels: {
    flex: 1,
    justifyContent: 'center',
  },
  interestedLabel: { marginTop: 2 },
  attendeeOverflow: { marginLeft: 4 },
  rsvpRow: {
    flexDirection: 'row',
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  rsvpButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  rsvpLabel: { textAlign: 'center' },
  attendeesScrollArea: {
    paddingLeft: 5,
    paddingRight: 5,
  },
  attendeesScrollView: { marginVertical: 5 },
  italic: { fontStyle: 'italic' },
})
