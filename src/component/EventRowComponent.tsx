import React from 'react'
import { Image, View } from 'react-native'
import { Text, TouchableRipple } from 'react-native-paper'
import type { EventListItem } from 'nyx-api'
import {
  attendancePhrase,
  eventFriends,
  eventIconRow,
  eventMetaParts,
  eventThumbUrl,
  otherAttendeesNoun,
  useTheme,
} from '../lib'
import { UserIconComponent } from './UserIconComponent'
import { selectSettings } from '../store/settings'
import { useAppSelector } from '../store/hooks'
import { useSessionClient } from '../lib/SessionClientContext'
import { eventRowStyles as styles } from './eventRowStyles'

type Props = {
  event: EventListItem
  onPress?: () => void
}

export const EventRowComponent = ({ event, onPress }: Props) => {
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = useTheme()
  const nyx = useSessionClient()
  const username = nyx?.username || nyx?.api.getAuth()?.username || ''
  const showSelf = useAppSelector(state => selectSettings(state).isEventSelfIconEnabled !== false)
  const thumb = eventThumbUrl(event.thumbnail_id)
  const phrase = attendancePhrase(event.going_people || 0, event.duration?.end)
  const meta = eventMetaParts(event)
  const summary = (event.summary || '').replace(/<[^>]+>/g, '').trim()
  const { icons, others } = eventIconRow(
    eventFriends(event.friends),
    { username, attendance: event.my_attendance },
    showSelf,
    event.going_people || 0,
  )
  const rowIcons = phrase ? icons : icons.filter(icon => icon.isSelf)
  const shownIcons = rowIcons.slice(0, 4)
  const overflow = rowIcons.length - shownIcons.length
  const hasIcons = shownIcons.length > 0

  return (
    <TouchableRipple
      rippleColor={colors.ripple}
      onPress={() => (typeof onPress === 'function' ? onPress() : null)}
      style={[
        styles.listRow,
        {
          backgroundColor: colors.row,
          borderTopColor: colors.card,
          marginBottom: blocks.small,
          paddingHorizontal: blocks.medium,
          paddingVertical: blocks.medium,
        },
      ]}>
      <View>
        <View style={styles.listHeader}>
          <View style={[styles.listHeaderText, { paddingRight: thumb ? blocks.medium : 0 }]}>
            <Text numberOfLines={2} style={[styles.emphasized, { color: colors.accent, fontSize: fontSizes.p }]}>
              {event.full_name}
            </Text>
            {!!meta.schedule && (
              <Text numberOfLines={2} style={[styles.listMetadata, { color: colors.faded, fontSize: fontSizes.small }]}>
                {meta.schedule}
              </Text>
            )}
            {!!meta.place && (
              <Text numberOfLines={2} style={[styles.listMetadata, { color: colors.faded, fontSize: fontSizes.small }]}>
                {meta.place}
              </Text>
            )}
          </View>
          {thumb ? <Image source={{ uri: thumb }} style={styles.listThumbnail} /> : null}
        </View>
        {summary.length > 0 && (
          <Text style={{ color: colors.text, fontSize: fontSizes.small, marginTop: blocks.medium }}>{summary}</Text>
        )}
        {(phrase || hasIcons) && (
          <View style={[styles.attendance, { marginTop: blocks.medium }]}>
            {!!phrase && <Text style={{ color: colors.text, fontSize: fontSizes.small }}>{phrase.lead} </Text>}
            {shownIcons.map(icon => (
              <UserIconComponent
                key={`${icon.isSelf ? 'me' : 'friend'}-${icon.username}`}
                username={icon.username}
                width={22}
                height={28}
                marginRight={4}
              />
            ))}
            {overflow > 0 && (
              <Text style={[styles.iconOverflow, { color: colors.faded, fontSize: fontSizes.small }]}>+{overflow}</Text>
            )}
            {hasIcons && others > 0 && !!phrase && (
              <Text style={{ color: colors.text, fontSize: fontSizes.small }}>a </Text>
            )}
            {!!phrase && (!hasIcons || others > 0) && (
              <>
                <View style={[styles.attendeeCount, { backgroundColor: colors.background }]}>
                  <Text style={[styles.emphasized, { color: colors.text, fontSize: fontSizes.small }]}>
                    {hasIcons ? others : event.going_people}
                  </Text>
                </View>
                <Text style={{ color: colors.text, fontSize: fontSizes.small }}>
                  {' '}
                  {hasIcons ? otherAttendeesNoun(others) : phrase.noun}
                </Text>
              </>
            )}
          </View>
        )}
      </View>
    </TouchableRipple>
  )
}
