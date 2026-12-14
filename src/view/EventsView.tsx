import React, { useMemo, useRef } from 'react'
import { RefreshControl, SectionList, View } from 'react-native'
import { Text } from 'react-native-paper'
import { useIsFocused } from '@react-navigation/native'
import type { EventListItem } from 'nyx-api'
import { EventsFilterBarComponent, EventRowComponent, FabComponent, SectionHeaderComponent } from '../component'
import { useListFocus } from '../discussions/useListFocus'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectActiveEventsQuery, selectEventAreas, selectEventCalendar, selectEventCategories, selectEventFilters } from '../store/eventsList'
import { changeEventFilters, loadEventsList } from '../store/eventsListActions'
import {
  filterEventsByAttendance,
  groupEventsByStartDate,
  sortEventsForList,
  t,
  useTheme,
  type EventListFilters,
  type EventSection,
} from '../lib'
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
  const sections = useMemo(
    () =>
      groupEventsByStartDate(
        sortEventsForList(filterEventsByAttendance(query?.data?.events || [], filters.attendance), {
          order: filters.order,
          epoch: filters.epoch,
        }),
      ),
    [query?.data?.events, filters.attendance, filters.order, filters.epoch],
  )
  const isFetching = query?.fetching ?? true
  const listRef = useRef<SectionList<EventListItem, EventSection>>(null)
  const nyx = useSessionClient()
  const load = (silent: boolean) => {
    if (nyx) void dispatch(loadEventsList(nyx, silent))
  }
  useListFocus(navigation, () => load(true), nyx)

  const onChange = (next: EventListFilters) => {
    if (nyx && dispatch(changeEventFilters(nyx, next))) {
      listRef.current?.getScrollResponder()?.scrollTo({ y: 0, animated: false })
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
      <SectionList
        ref={listRef}
        sections={sections}
        extraData={theme}
        stickySectionHeadersEnabled
        style={[listScreenStyles.fill, eventScreenStyles.sectionList]}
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
        renderSectionHeader={({ section }) =>
          section.title ? <SectionHeaderComponent title={section.title} /> : null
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
