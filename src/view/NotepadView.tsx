import React, { useCallback, useState } from 'react'
import { RefreshControl, SectionList, View } from 'react-native'
import { FAB, Portal, Text, TouchableRipple } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import { useFocusEffect, useIsFocused } from '@react-navigation/native'
import { androidStackBottomInset, SafeBottom, SearchFieldComponent, SectionHeaderComponent } from '../component'
import { NotepadListFallback } from '../component/NotepadListFallback'
import { foldSearch, formatDate, Styling, NOTEPAD_CREATE_URL, t } from '../lib'
import type { NotepadListEntry } from '../lib'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectNotepadList, selectNotepadSource } from '../store/notepad'
import { loadNotepadList } from '../store/notepadActions'
import { useSessionClient } from '../lib/SessionClientContext'
import { useTheme } from '../lib/Theme'

const SOURCE_LABEL = {
  api: 'z api',
  html: 'z html s bearer',
  cookies: 's cookies',
}

const when = (entry: NotepadListEntry) => {
  const value = entry.updated_at || entry.inserted_at || ''
  if (value.length < 11) {
    return ''
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
    return formatDate(value).replace('  T', '  ')
  }
  return value
}

export const NotepadView = ({ navigation }) => {
  const nyx = useSessionClient()
  const theme = useTheme()
  const isFocused = useIsFocused()
  const dispatch = useAppDispatch()
  const { sections, error: loadError, load: request } = useAppSelector(selectNotepadList)
  const username = nyx?.username || nyx?.api.getAuth()?.username
  const source = useAppSelector(state => selectNotepadSource(state, username))
  const isFetching = !!request
  const [query, setQuery] = useState('')
  const load = useCallback(() => {
    if (nyx) void dispatch(loadNotepadList(nyx))
  }, [dispatch, nyx])
  useFocusEffect(load)

  if (!theme?.colors) {
    return null
  }

  const needle = foldSearch(query.trim())
  const visible = needle
    ? sections
        .map(section => ({
          ...section,
          entries: section.entries.filter(entry => foldSearch(entry.title || `#${entry.id}`).includes(needle)),
        }))
        .filter(section => section.entries.length > 0)
    : sections

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <SearchFieldComponent value={query} onChangeText={setQuery} placeholder={t('notepad.search')} />
      <SectionList
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 88 }}
        sections={visible.map(section => ({
          id: section.id,
          title: section.title || t('notepad.uncategorized'),
          data: section.entries,
        }))}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled
        keyExtractor={item => `${item.id}`}
        refreshing={isFetching}
        refreshControl={
          <RefreshControl refreshing={isFetching} onRefresh={load} tintColor={theme.colors.primary} />
        }
        ListEmptyComponent={
          isFetching ? null : (
            <SectionHeaderComponent title={loadError || t('empty')} backgroundColor={theme.colors.surface} />
          )
        }
        renderSectionHeader={({ section }) => <SectionHeaderComponent title={section.title} />}
        renderItem={({ item }) => {
          const isPublic = item.public === true
          const isPrivate = item.public === false
          return (
          <TouchableRipple
            rippleColor={theme.colors.ripple}
            onPress={() => navigation.push('notepadEntry', { entryId: item.id })}
            style={{
              backgroundColor: theme.colors.row,
              paddingLeft: theme.metrics.blocks.small,
              paddingRight: theme.metrics.blocks.medium,
              marginBottom: theme.metrics.blocks.small,
              borderColor: theme.colors.row,
              borderLeftWidth: 3,
              borderLeftColor: isPublic ? theme.colors.primary : theme.colors.row,
            }}>
            <View style={[Styling.groups.flexRowSpbCentered, { minHeight: theme.metrics.blocks.rowDiscussion }]}>
              <Text
                numberOfLines={1}
                style={{
                  flex: 1,
                  marginRight: theme.metrics.blocks.small,
                  fontSize: theme.metrics.fontSizes.p - 1,
                  color: theme.colors.text,
                  opacity: isPrivate ? 0.9 : 1,
                }}>
                {item.title || `#${item.id}`}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text
                  numberOfLines={1}
                  style={{
                    width: theme.metrics.fontSizes.small * 13,
                    textAlign: 'right',
                    color: theme.colors.disabled,
                    fontSize: theme.metrics.fontSizes.small,
                    fontVariant: ['tabular-nums'],
                  }}>
                  {when(item)}
                </Text>
                <View
                  style={{
                    width: theme.metrics.fontSizes.p,
                    marginLeft: theme.metrics.blocks.small,
                    alignItems: 'center',
                  }}>
                  {(isPublic || isPrivate) && (
                    <Icon
                      name={isPublic ? 'globe' : 'lock'}
                      size={theme.metrics.fontSizes.p}
                      color={theme.colors.text}
                      style={{ opacity: 0.9 }}
                    />
                  )}
                </View>
              </View>
            </View>
          </TouchableRipple>
          )
        }}
      />
      <SafeBottom min={androidStackBottomInset}>
        {insetBottom => (
          <>
            {source ? (
              <View
                style={{
                  paddingHorizontal: theme.metrics.blocks.medium,
                  paddingTop: theme.metrics.blocks.small,
                  paddingBottom: theme.metrics.blocks.small + insetBottom,
                  borderTopWidth: 1,
                  borderTopColor: theme.colors.surface,
                }}>
                <Text style={{ color: theme.colors.disabled, fontSize: theme.metrics.fontSizes.small }}>
                  {SOURCE_LABEL[source]}
                </Text>
              </View>
            ) : null}
            <Portal>
              <FAB
                style={{
                  position: 'absolute',
                  right: 16,
                  bottom: insetBottom + (source ? 36 : 0),
                  backgroundColor: theme.colors.primary,
                }}
                icon={'plus'}
                visible={isFocused}
                onPress={() => navigation.push('notepadEdit', { url: NOTEPAD_CREATE_URL })}
              />
            </Portal>
          </>
        )}
      </SafeBottom>
      {nyx && isFocused && request?.phase === 'web' ? (
        <NotepadListFallback key={request.id} nyx={nyx} requestId={request.id} />
      ) : null}
    </View>
  )
}
