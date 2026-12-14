import { StyleSheet } from 'react-native'
import { HEADER_HEIGHT } from '../component/eventsFilterBarStyles'
import { TIMELINE_NOW_LINE } from '../lib/eventTimeline'

const timelineOverlay = { position: 'absolute', zIndex: 1 } as const

export const eventScreenStyles = StyleSheet.create({
  list: { height: '100%' },
  sectionList: { marginTop: HEADER_HEIGHT },
  listContent: {
    paddingBottom: 88,
  },
  emptyList: {
    textAlign: 'center',
    marginTop: 24,
  },
  nowLine: {
    ...timelineOverlay,
    left: 0,
    height: TIMELINE_NOW_LINE,
  },
  tick: {
    ...timelineOverlay,
    right: 0,
  },
  tickLabel: {
    ...timelineOverlay,
    textAlign: 'right',
  },
})
