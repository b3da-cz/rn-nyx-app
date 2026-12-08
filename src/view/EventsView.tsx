import React, { useMemo, useRef } from 'react'
import { FlatList, RefreshControl, View } from 'react-native'
import { Text } from 'react-native-paper'
import { useIsFocused } from '@react-navigation/native'
import type { EventListItem } from 'nyx-api'
import { EventsFilterBarComponent, EventRowComponent, FabComponent } from '../component'
import { useListFocus } from '../discussions/useListFocus'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectActiveEventsQuery, selectEventAreas, selectEventCalendar, selectEventCategories, selectEventFilters } from '../store/eventsList'
import { changeEventFilters, loadEventsList } from '../store/eventsListActions'
import { filterEventsByAttendance, t, useTheme, type EventListFilters } from '../lib'
import { selectSettings } from '../store/settings'
import { useSessionClient } from '../lib/SessionClientContext'
import { eventScreenStyles } from './eventScreenStyles'
import { listScreenStyles } from './listScreenStyles'

type Props = {
  navigation: any
}

export const EventsView = ({ navigation }: Props) => {
  const isBottomTabs = useAppSelector(state => selectSettings(state).isBottomTabs)
  const theme = useTheme()
  const isFocused = useIsFocused()
  const dispatch = useAppDispatch()
  const filters = useAppSelector(selectEventFilters)
  const query = useAppSelector(selectActiveEventsQuery)
  const categories = useAppSelector(selectEventCategories)
  const areas = useAppSelector(selectEventAreas)
  const calendar = useAppSelector(selectEventCalendar)
  const events = useMemo(
    () => filterEventsByAttendance(query?.data?.events || [], filters.attendance),
    [query?.data?.events, filters.attendance],
  )
  const isFetching = query?.fetching ?? true
  const listRef = useRef<FlatList<EventListItem>>(null)
  const nyx = useSessionClient()
  const load = (silent: boolean) => {
    if (nyx) void dispatch(loadEventsList(nyx, silent))
  }
  useListFocus(navigation, () => load(true), nyx)

  const onChange = (next: EventListFilters) => {
    if (nyx && dispatch(changeEventFilters(nyx, next))) {
      listRef.current?.scrollToOffset({ offset: 0, animated: false })
    }
  }

  return (
    <View style={[listScreenStyles.fill, eventScreenStyles.list, { backgroundColor: theme.colors.background }]}>
      <EventsFilterBarComponent
        filters={filters}
        categories={categories}
        areas={areas}
        calendar={calendar}
        onChange={onChange}
      />
      <FlatList
        ref={listRef}
        data={events}
        keyExtractor={event => `${event.discussion_id}`}
        contentContainerStyle={[eventScreenStyles.listContent, listScreenStyles.emptyContent]}
        refreshControl={
          <RefreshControl
            refreshing={isFetching}
            onRefresh={() => load(false)}
            colors={[theme.colors.primary, theme.colors.secondary, theme.colors.tertiary]}
          />
        }
        ListEmptyComponent={
          isFetching ? null : (
            <Text style={[eventScreenStyles.emptyList, { color: theme.colors.faded }]}>{t('events.empty')}</Text>
          )
        }
        renderItem={({ item }) => (
          <EventRowComponent
            event={item}
            onPress={() => {
              if (item.discussion_id == null) {
                return
              }
              navigation.navigate('discussion', { discussionId: item.discussion_id })
            }}
          />
        )}
      />
      <FabComponent
        isVisible={isFocused}
        iconOpen={'close'}
        iconClosed={'plus'}
        paddingBottom={isBottomTabs ? 45 : 0}
        backgroundColor={theme.colors.primary}
        onPress={() => {}}
        actions={[
          {
            icon: 'calendar',
            label: t('events.timeline'),
            style: { backgroundColor: theme.colors.primary },
            onPress: () => navigation.navigate('eventTimeline'),
          },
          {
            icon: 'plus',
            label: t('events.create'),
            style: { backgroundColor: theme.colors.primary },
            onPress: () => navigation.navigate('eventCreate'),
          },
        ]}
      />
    </View>
  )
}
