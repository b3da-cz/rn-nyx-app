import React, { useCallback, useLayoutEffect } from 'react'
import { Platform, ScrollView, Text as NativeText, ToastAndroid, View } from 'react-native'
import Clipboard from '@react-native-clipboard/clipboard'
import { ActivityIndicator, Text } from 'react-native-paper'
import { useFocusEffect, useIsFocused } from '@react-navigation/native'
import { androidStackBottomInset, FabComponent, StackHeaderComponent } from '../component'
import {
  formatDate,
  notepadBody,
  notepadCodeKind,
  notepadEditUrl,
  notepadPlainUrl,
  notepadReaderUrl,
  t,
} from '../lib'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectNotepadEntry } from '../store/notepad'
import { loadNotepadEntry } from '../store/notepadActions'
import { FileView } from './FileView'
import { useSessionClient } from '../lib/SessionClientContext'
import { useTheme } from '../lib/Theme'
import { listScreenStyles } from './listScreenStyles'
import { notepadScreenStyles as styles } from './notepadScreenStyles'

const stamp = (value?: string) => {
  if (!value) {
    return ''
  }
  return value.length >= 11 ? formatDate(value) : value
}

const copyText = (value: string) => {
  Clipboard.setString(value)
  if (Platform.OS === 'android') {
    ToastAndroid.showWithGravity(t('coppied'), ToastAndroid.LONG, ToastAndroid.BOTTOM)
  }
}

export const NotepadEntryView = ({ navigation, route }) => {
  const entryId = route?.params?.entryId
  const nyx = useSessionClient()
  const theme = useTheme()
  const dispatch = useAppDispatch()
  const loaded = useAppSelector(state => selectNotepadEntry(state, entryId))
  const entry = loaded?.entry
  const isFetching = !!loaded?.requestId
  const isFocused = useIsFocused()

  useFocusEffect(useCallback(() => {
    if (nyx && entryId != null) void dispatch(loadNotepadEntry(nyx, entryId))
  }, [dispatch, nyx, entryId]))

  const body = notepadBody(entry)
  const codeKind = notepadCodeKind(body)
  const created = stamp(entry?.inserted_at)
  const updated = stamp(entry?.updated_at)

  useLayoutEffect(() => {
    if (!theme?.colors) {
      return
    }
    const lines = [
      created ? `${t('notepad.created')} ${created}` : '',
      updated ? `${t('notepad.updated')} ${updated}` : '',
      entry?.public ? t('notepad.public') : '',
    ].filter(Boolean)
    navigation.setOptions({
      title: entry?.title || t('notepad.title'),
      header: (props: any) => (
        <StackHeaderComponent
          {...props}
          theme={theme}
          rightMaxWidth="68%"
          right={
            lines.length ? (
              <View>
                {lines.map(line => (
                  <NativeText
                    key={line}
                    numberOfLines={1}
                    style={[
                      styles.entryMetadata,
                      {
                        color: theme.colors.disabled,
                        fontSize: theme.metrics.fontSizes.small,
                        lineHeight: Math.round(theme.metrics.fontSizes.small * 1.3),
                      },
                    ]}>
                    {line}
                  </NativeText>
                ))}
              </View>
            ) : undefined
          }
        />
      ),
    })
  }, [navigation, theme, entry, created, updated])

  if (!theme?.colors) {
    return null
  }

  return (
    <View style={[listScreenStyles.fill, { backgroundColor: theme.colors.background }]}>
      {isFetching && !entry && <ActivityIndicator color={theme.colors.primary} style={styles.entryLoading} />}
      {!!entry && (
        <View
          style={[
            listScreenStyles.fill,
            {
              backgroundColor: theme.colors.surface,
              paddingHorizontal: codeKind ? 0 : theme.metrics.blocks.medium,
              paddingTop: codeKind ? 0 : theme.metrics.blocks.medium,
            },
          ]}>
          {codeKind ? (
            <FileView inline source={body} name={`note.${codeKind}`} />
          ) : (
            <ScrollView contentContainerStyle={styles.scrollContent}>
              <Text selectable style={{ color: theme.colors.text, fontSize: theme.metrics.fontSizes.p }}>
                {body}
              </Text>
            </ScrollView>
          )}
        </View>
      )}
      {!isFetching && !entry && (
        <Text style={{ color: theme.colors.disabled, margin: theme.metrics.blocks.medium }}>{t('empty')}</Text>
      )}
      <FabComponent
        isVisible={isFocused && !!entry}
        iconOpen={'pencil'}
        iconClosed={'pencil'}
        paddingBottom={androidStackBottomInset}
        backgroundColor={theme.colors.primary}
        onPress={isOpen => {
          if (isOpen && entry) {
            navigation.push('notepadEdit', { url: notepadEditUrl(entry.id) })
          }
        }}
        actions={
          entry
            ? [
                {
                  icon: 'content-copy',
                  label: t('notepad.copy'),
                  style: { backgroundColor: theme.colors.primary },
                  onPress: () => copyText(body),
                },
                {
                  icon: 'link-variant',
                  label: t('notepad.sharePlain'),
                  style: { backgroundColor: theme.colors.primary },
                  onPress: () => copyText(notepadPlainUrl(entry.id)),
                },
                ...(entry.public === true
                  ? []
                  : [
                      {
                        icon: 'book-open-variant',
                        label: t('notepad.shareReader'),
                        style: { backgroundColor: theme.colors.primary },
                        onPress: () => copyText(notepadReaderUrl(entry.id)),
                      },
                    ]),
              ]
            : []
        }
      />
    </View>
  )
}
