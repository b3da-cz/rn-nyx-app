import { StyleSheet } from 'react-native'
import { TIMELINE_DATE_WIDTH, TIMELINE_ICON_HEIGHT } from '../lib/eventTimeline'

export const TIMELINE_BLOCK_PADDING_HORIZONTAL = 4
export const TIMELINE_BLOCK_PADDING_VERTICAL = 2

export const eventRowStyles = StyleSheet.create({
  emphasized: { fontWeight: '700' },
  listRow: { borderTopWidth: 2 },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  listHeaderText: { flex: 1 },
  listMetadata: { marginTop: 2 },
  listThumbnail: {
    width: 72,
    height: 72,
  },
  attendance: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  iconOverflow: { marginRight: 4 },
  attendeeCount: {
    borderRadius: 4,
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  timelineDay: { justifyContent: 'center' },
  timelineDivider: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    height: 1,
  },
  timelineDate: {
    width: TIMELINE_DATE_WIDTH,
    paddingLeft: 8,
  },
  timelineBlock: {
    position: 'absolute',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: 3,
    zIndex: 2,
  },
  timelineBlockContent: {
    flex: 1,
    overflow: 'hidden',
    paddingHorizontal: TIMELINE_BLOCK_PADDING_HORIZONTAL,
    paddingVertical: TIMELINE_BLOCK_PADDING_VERTICAL,
  },
  timelineIcons: {
    marginTop: 'auto',
    height: TIMELINE_ICON_HEIGHT,
    flexDirection: 'row',
    overflow: 'hidden',
  },
})
