import React, { FC, useEffect, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Button, Dialog, Portal, Text, TouchableRipple } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import {
  CustomReminderList,
  getCustomReminderLists,
  subscribeCustomReminders,
  t,
  Theme,
  useTheme,
} from '../lib'
import { targetDialogStyles } from './targetDialogStyles'

type Props = {
  visible: boolean
  post: any
  mailMode?: boolean
  theme?: Theme
  onDismiss: () => void
  onSaveToNyx: () => void
  onSaveToCustomList: (listId: string) => void
}

export const ReminderTargetDialog: FC<Props> = ({
  visible,
  post,
  mailMode,
  theme: themeProp,
  onDismiss,
  onSaveToNyx,
  onSaveToCustomList,
}) => {
  const hookTheme = useTheme()
  const theme = themeProp || hookTheme
  const colors = theme?.colors || ({} as any)
  const fontSizes = theme?.metrics?.fontSizes || { h3: 16, p: 14, small: 12 }
  const [lists, setLists] = useState<CustomReminderList[]>([])

  useEffect(() => {
    if (!visible) return
    let active = true
    getCustomReminderLists().then(loaded => {
      if (active) setLists(loaded)
    })
    const unsub = subscribeCustomReminders(() => {
      getCustomReminderLists().then(loaded => {
        if (active) setLists(loaded)
      })
    })
    return () => {
      active = false
      unsub()
    }
  }, [visible])

  if (!visible || !post) return null

  const isMail = Boolean(mailMode || post.location === 'mail' || !post.discussion_id)
  const nyxLabel = isMail
    ? t('reminders.saveToNyxMail') || 'Uložit do pošty na Nyxu'
    : t('reminders.saveToNyxDiscussion') || 'Uložit do diskuzí na Nyxu'

  return (
    <Portal>
      <Dialog
        visible={visible}
        onDismiss={onDismiss}
        style={[targetDialogStyles.dialog, styles.dialog, { backgroundColor: colors.surface || '#222426' }]}>
        {/* Header */}
        <View
          style={[
            targetDialogStyles.header,
            { backgroundColor: colors.card || '#2a2b2e', borderBottomColor: colors.border || '#333' },
          ]}>
          <Icon name="bell" size={18} color={colors.primary || '#d32f2f'} style={targetDialogStyles.headerIcon} />
          <Text style={[targetDialogStyles.headerTitle, { color: colors.text, fontSize: fontSizes.h3 }]}>
            {t('reminders.targetDialogTitle') || 'Přidat do připomínek'}
          </Text>
          <TouchableRipple onPress={onDismiss} style={targetDialogStyles.iconButton}>
            <Icon name="x" size={18} color={colors.disabled || '#888'} />
          </TouchableRipple>
        </View>

        <Dialog.Content style={targetDialogStyles.content}>
          {/* Top Primary Button: Nyx Reminders */}
          <TouchableRipple
            onPress={onSaveToNyx}
            rippleColor={colors.ripple}
            style={[targetDialogStyles.choiceRow, styles.nyxButton, { backgroundColor: colors.primary || '#d32f2f' }]}>
            <>
              <Icon name="bell" size={18} color="#FFFFFF" style={styles.nyxIcon} />
              <Text style={[styles.nyxLabel, { fontSize: fontSizes.p }]}>
                {nyxLabel}
              </Text>
            </>
          </TouchableRipple>

          {/* Section Divider / Label */}
          <View
            style={[targetDialogStyles.sectionHeader, { backgroundColor: colors.card || '#2a2b2e' }]}>
            <Text style={[targetDialogStyles.sectionTitle, { color: colors.faded || '#888' }]}>
              {t('reminders.saveToCustom') || 'Uložit do vlastního seznamu'}
            </Text>
          </View>

          {/* Custom Lists List or Empty State */}
          {lists.length > 0 ? (
            <ScrollView style={styles.list} nestedScrollEnabled>
              {lists.map(list => {
                const count = list.posts?.length || 0
                return (
                  <TouchableRipple
                    key={list.id}
                    onPress={() => onSaveToCustomList(list.id)}
                    rippleColor={colors.ripple}
                    style={[
                      targetDialogStyles.choice,
                      targetDialogStyles.choiceRow,
                      targetDialogStyles.compactChoice,
                      {
                        backgroundColor: colors.row || colors.card || '#1a1b1d',
                        borderLeftColor: colors.secondary || '#4dabf7',
                      },
                    ]}>
                    <>
                      <Icon
                        name="bookmark"
                        size={16}
                        color={colors.secondary || '#4dabf7'}
                        style={styles.listIcon}
                      />
                      <View style={styles.listLabel}>
                        <Text
                          numberOfLines={1}
                          style={[styles.listTitle, { color: colors.text, fontSize: fontSizes.p }]}>
                          {list.name}
                        </Text>
                      </View>
                      <Text style={[styles.listCount, { color: colors.faded || '#888', fontSize: fontSizes.small }]}>
                        {count} {count === 1 ? 'příspěvek' : count >= 2 && count <= 4 ? 'příspěvky' : 'příspěvků'}
                      </Text>
                      <Icon name="plus" size={16} color={colors.secondary || '#4dabf7'} />
                    </>
                  </TouchableRipple>
                )
              })}
            </ScrollView>
          ) : (
            <View
              style={[
                styles.empty,
                { backgroundColor: colors.card || '#2a2b2e', borderColor: colors.border || '#333' },
              ]}>
              <Icon name="info" size={24} color={colors.secondary || '#4dabf7'} style={styles.emptyIcon} />
              <Text
                style={[styles.emptyTitle, { color: colors.text, fontSize: fontSizes.p }]}>
                {t('reminders.noCustomLists') || 'Nemáte žádné vlastní seznamy'}
              </Text>
              <Text
                style={[styles.emptyHint, { color: colors.faded || '#888', fontSize: fontSizes.small }]}>
                {t('reminders.noCustomListsHint') ||
                  'Můžete je vytvořit v záložce Připomínky > Vlastní.'}
              </Text>
            </View>
          )}
        </Dialog.Content>

        <Dialog.Actions style={targetDialogStyles.actions}>
          <Button onPress={onDismiss} color={colors.disabled || '#888'}>
            {t('cancel') || 'Zrušit'}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  )
}

const styles = StyleSheet.create({
  dialog: { maxHeight: '85%' },
  nyxButton: { paddingVertical: 10, paddingHorizontal: 12, justifyContent: 'center', marginBottom: 4 },
  nyxIcon: { marginRight: 8 },
  nyxLabel: { color: '#FFFFFF', fontWeight: '700' },
  list: { maxHeight: 240 },
  listIcon: { marginRight: 10 },
  listLabel: { flex: 1 },
  listTitle: { fontWeight: 'bold' },
  listCount: { marginRight: 8 },
  empty: { padding: 14, borderRadius: 0, borderWidth: 0.5, marginBottom: 2, alignItems: 'center' },
  emptyIcon: { marginBottom: 6 },
  emptyTitle: { fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  emptyHint: { textAlign: 'center' },
})
