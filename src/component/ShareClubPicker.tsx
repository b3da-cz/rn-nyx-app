import React, { FC, useEffect, useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, TextInput, View } from 'react-native'
import { Text, TouchableRipple } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import { Nyx, ShareClub, Theme, parseShareDiscussions, t } from '../lib'
import { targetDialogStyles } from './targetDialogStyles'

type Props = { nyx: Nyx; theme?: Theme; onSelectClub: (club: ShareClub) => void }

export const ShareClubPicker: FC<Props> = ({ nyx, theme, onSelectClub }) => {
  const [searchPhrase, setSearchPhrase] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [searchResults, setSearchResults] = useState<ShareClub[]>([])
  const [history, setHistory] = useState<ShareClub[]>([])
  const colors = theme?.colors || ({} as any)
  const fontSizes = theme?.metrics?.fontSizes || { p: 14, small: 12 }

  useEffect(() => {
    let isMounted = true
    nyx?.api?.getHistory?.(true)
      .then((res: any) => {
        if (isMounted && res?.discussions) setHistory(parseShareDiscussions(res.discussions).slice(0, 5))
      })
      .catch(() => null)
    return () => { isMounted = false }
  }, [nyx])

  const handleSearch = async (text: string) => {
    setSearchPhrase(text)
    const trimmed = text.trim()
    if (trimmed.length >= 3 && nyx?.api) {
      setIsSearching(true)
      try {
        const res: any = await nyx.api.search(trimmed, true)
        setSearchResults(parseShareDiscussions(res?.discussion?.discussions || []))
      } catch (_) {
        setSearchResults([])
      } finally {
        setIsSearching(false)
      }
    } else {
      setSearchResults([])
    }
  }

  const renderSectionHeader = (title: string) => (
    <View style={[targetDialogStyles.sectionHeader, { backgroundColor: colors.tertiary || '#4a0e0e' }]}>
      <Text style={[targetDialogStyles.sectionTitle, styles.sectionTitle]}>{title}</Text>
    </View>
  )

  const renderItem = (item: ShareClub, prefix: string) => {
    const isUnread = (item.unreadCount ?? 0) > 0
    const textColor = isUnread ? colors.text : colors.disabled
    const borderColor = isUnread ? (colors.primary || '#d32f2f') : (colors.row || colors.card || '#1a1b1d')
    return (
      <TouchableRipple
        key={`${prefix}_${item.id}`}
        onPress={() => onSelectClub(item)}
        style={[
          targetDialogStyles.choice,
          targetDialogStyles.compactChoice,
          { backgroundColor: colors.row || colors.card || '#1a1b1d', borderLeftColor: borderColor },
        ]}>
        <View style={styles.clubRow}>
          <Text numberOfLines={1} style={[styles.clubName, { color: textColor, fontSize: fontSizes.p }]}>{item.name}</Text>
          {isUnread && (
            <Text style={[styles.unreadCount, { color: textColor, fontSize: fontSizes.small }]}>
              {String(item.unreadCount)}
            </Text>
          )}
        </View>
      </TouchableRipple>
    )
  }

  const filteredHistory = searchPhrase.trim().length > 0 && searchResults.length === 0
    ? history.filter(h => h.name.toLowerCase().includes(searchPhrase.trim().toLowerCase()))
    : history
  const noClubsStyle = [styles.noClubs, { color: colors.disabled }]

  return (
    <View>
      <View
        style={[
          styles.searchRow,
          {
            backgroundColor: colors.background || '#161719',
            borderBottomColor: isFocused ? (colors.primary || '#d32f2f') : 'transparent',
          },
        ]}>
        <Icon name="search" size={15} color={isFocused ? (colors.primary || '#d32f2f') : colors.disabled} />
        <TextInput
          value={searchPhrase}
          onChangeText={handleSearch}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={t('share.searchClub') || 'Hledat klub...'}
          placeholderTextColor={colors.disabled}
          selectionColor={colors.primary}
          style={[styles.searchInput, { color: colors.text, fontSize: fontSizes.p }]}
        />
        {searchPhrase.length > 0 && (
          <TouchableRipple onPress={() => handleSearch('')} style={targetDialogStyles.iconButton}>
            <Icon name="x" size={15} color={colors.disabled} />
          </TouchableRipple>
        )}
      </View>
      <ScrollView style={styles.list} contentContainerStyle={styles.listContent} keyboardShouldPersistTaps="handled">
        {isSearching ? (
          <ActivityIndicator size="small" color={colors.primary} style={styles.loading} />
        ) : searchPhrase.trim().length >= 3 ? (
          searchResults.length > 0 ? (
            <>{renderSectionHeader(t('share.searchResults') || 'Výsledky hledání')}{searchResults.map(c => renderItem(c, 's'))}</>
          ) : (
            <Text style={noClubsStyle}>{t('share.noClubs') || 'Žádné kluby nenalezeny'}</Text>
          )
        ) : searchPhrase.trim().length > 0 ? (
          filteredHistory.length > 0 ? (
            <>{renderSectionHeader(t('share.recentClubs') || 'Poslední navštívené')}{filteredHistory.map(c => renderItem(c, 'fh'))}</>
          ) : (
            <Text style={noClubsStyle}>{t('share.noClubs') || 'Žádné kluby nenalezeny'}</Text>
          )
        ) : history.length > 0 ? (
          <View>{renderSectionHeader(t('share.recentClubs') || 'Poslední navštívené')}{history.map(c => renderItem(c, 'h'))}</View>
        ) : null}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  sectionTitle: { color: '#fff' },
  clubRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  clubName: { flex: 1 },
  unreadCount: { marginLeft: 8 },
  searchRow: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 2, paddingHorizontal: 8 },
  searchInput: { flex: 1, height: 38, paddingHorizontal: 8 },
  list: { maxHeight: 320 },
  listContent: { marginTop: 3 },
  loading: { marginVertical: 16 },
  noClubs: { textAlign: 'center', marginVertical: 20 },
})
