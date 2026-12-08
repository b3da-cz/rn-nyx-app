import { StyleSheet } from 'react-native'
import { TIMELINE_NOW_LINE } from '../lib/eventTimeline'

const timelineOverlay = { position: 'absolute', zIndex: 1 } as const

export const eventScreenStyles = StyleSheet.create({
  list: { height: '100%' },
  listContent: {
    paddingTop: 50,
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
