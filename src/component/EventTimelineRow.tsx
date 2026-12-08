import React, { useState } from 'react'
import { View } from 'react-native'
import { Text, TouchableRipple } from 'react-native-paper'
import type { EventFriendInput, TimelineDay } from '../lib'
import {
  eventFriends,
  eventIconRow,
  TIMELINE_ICON_HEIGHT,
  TIMELINE_ICON_WIDTH,
  timelineIconCount,
  useTheme,
} from '../lib'
import { UserIconComponent } from './UserIconComponent'
import { selectSettings } from '../store/settings'
import { useAppSelector } from '../store/hooks'
import { useSessionClient } from '../lib/SessionClientContext'
import { eventRowStyles as styles, TIMELINE_BLOCK_PADDING_HORIZONTAL, TIMELINE_BLOCK_PADDING_VERTICAL } from './eventRowStyles'

export type TimelineBlockModel = {
  discussionId: number
  title: string
  summary: string
  clock: string | null
  attendance: 'going' | 'interested'
  column: number
  columns: number
  friends: EventFriendInput[]
  startMs: number
  endMs: number
}

type DayProps = {
  day: TimelineDay
  height: number
  isToday: boolean
  dividerInset: number
}

export const EventTimelineDay = ({ day, height, isToday, dividerInset }: DayProps) => {
  const {
    colors,
    metrics: { fontSizes },
  } = useTheme()
  const dateColor = isToday ? colors.accent : colors.text
  return (
    <View
      style={[styles.timelineDay, { height, backgroundColor: day.isWeekend ? colors.card : colors.background }]}
    >
      <View
        pointerEvents={'none'}
        style={[styles.timelineDivider, { right: dividerInset, backgroundColor: colors.border }]}
      />
      <View style={styles.timelineDate}>
        <Text style={[styles.emphasized, { color: dateColor, fontSize: fontSizes.small }]}>{day.weekday}</Text>
        <Text style={{ color: dateColor, fontSize: fontSizes.small }}>{day.label}</Text>
        {!!day.yearLabel && (
          <Text style={{ color: isToday ? colors.accent : colors.faded, fontSize: fontSizes.small }}>
            {day.yearLabel}
          </Text>
        )}
      </View>
    </View>
  )
}

type BlockProps = {
  block: TimelineBlockModel
  top: number
  height: number
  left: number
  width: number
  onPress: (discussionId: number) => void
}

export const EventTimelineBlock = ({ block, top, height, left, width, onPress }: BlockProps) => {
  const {
    colors,
    metrics: { fontSizes },
  } = useTheme()
  const nyx = useSessionClient()
  const username = nyx?.username || nyx?.api.getAuth()?.username || ''
  const showSelf = useAppSelector(state => selectSettings(state).isEventSelfIconEnabled !== false)
  const icons = eventIconRow(eventFriends(block.friends), { username, attendance: block.attendance }, showSelf).icons
  const [frame, setFrame] = useState({ width: 0, height: 0 })
  const [textHeight, setTextHeight] = useState(0)
  const visibleIcons = icons.slice(
    0,
    timelineIconCount(
      icons.length,
      frame.width - 2 * TIMELINE_BLOCK_PADDING_HORIZONTAL,
      frame.height - 2 * TIMELINE_BLOCK_PADDING_VERTICAL,
      textHeight,
    ),
  )
  if (height <= 0 || width <= 0) {
    return null
  }
  return (
    <TouchableRipple
      rippleColor={colors.ripple}
      onPress={() => onPress(block.discussionId)}
      style={[
        styles.timelineBlock,
        {
          top,
          left,
          width,
          height,
          backgroundColor: colors.background,
          borderColor: colors.border,
          borderLeftColor: block.attendance === 'going' ? colors.primary : colors.secondary,
        },
      ]}
    >
      <View
        style={styles.timelineBlockContent}
        onLayout={event => {
          const nextWidth = event.nativeEvent.layout.width
          const nextHeight = event.nativeEvent.layout.height
          setFrame(prev => (prev.width === nextWidth && prev.height === nextHeight ? prev : { width: nextWidth, height: nextHeight }))
        }}
      >
        <View
          onLayout={event => {
            const nextHeight = event.nativeEvent.layout.height
            setTextHeight(prev => (prev === nextHeight ? prev : nextHeight))
          }}
        >
          <Text numberOfLines={1} style={[styles.emphasized, { color: colors.accent, fontSize: fontSizes.small }]}>
            {block.title}
          </Text>
          {!!block.clock && (
            <Text numberOfLines={1} style={{ color: colors.faded, fontSize: fontSizes.small }}>
              {block.clock}
            </Text>
          )}
          {!!block.summary && (
            <Text numberOfLines={2} style={{ color: colors.text, fontSize: fontSizes.small }}>
              {block.summary}
            </Text>
          )}
        </View>
        {visibleIcons.length > 0 && (
          <View style={styles.timelineIcons}>
            {visibleIcons.map(icon => (
              <UserIconComponent
                key={`${icon.isSelf ? 'me' : 'friend'}-${icon.username}`}
                username={icon.username}
                width={TIMELINE_ICON_WIDTH}
                height={TIMELINE_ICON_HEIGHT}
                marginRight={2}
              />
            ))}
          </View>
        )}
      </View>
    </TouchableRipple>
  )
}
