import React, { FC, useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Button, Dialog, Portal, Text, TouchableRipple } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import { Nyx, SharedData, Theme, t } from '../lib'
import { ShareClubPicker } from './ShareClubPicker'
import { SharePreviewBox } from './SharePreviewBox'
import { ErrorBoundary } from './ErrorBoundary'
import { targetDialogStyles } from './targetDialogStyles'

import type { ShareDestination } from '../store/incomingShares'

type Props = {
  visible: boolean
  sharedData: SharedData | null
  nyx: Nyx
  theme?: Theme
  onSelectDestination: (dest: ShareDestination, sharedData: SharedData) => void
  onDismiss: () => void
}

export const ShareTargetDialog: FC<Props> = ({ visible, sharedData, nyx, theme, onSelectDestination, onDismiss }) => {
  const [step, setStep] = useState<'target' | 'club'>('target')

  useEffect(() => {
    if (visible) {
      setStep('target')
    }
  }, [visible])

  if (!visible || !sharedData) return null

  const colors = theme?.colors || ({} as any)
  const fontSizes = theme?.metrics?.fontSizes || { h3: 16, p: 14, small: 12 }

  const handleDismiss = () => {
    setStep('target')
    onDismiss()
  }

  const renderTargetRow = (icon: string, iconColor: string, title: string, desc: string, onPress: () => void) => (
    <TouchableRipple
      onPress={onPress}
      style={[
        targetDialogStyles.choice,
        targetDialogStyles.choiceRow,
        styles.target,
        { backgroundColor: colors.row || colors.card || '#1a1b1d', borderLeftColor: iconColor },
      ]}>
      <>
        <Icon name={icon} size={20} color={iconColor} style={styles.targetIcon} />
        <View style={styles.targetText}>
          <Text style={[styles.targetTitle, { color: colors.text, fontSize: fontSizes.p }]}>{title}</Text>
          <Text style={[styles.targetDescription, { color: colors.disabled, fontSize: fontSizes.small }]}>{desc}</Text>
        </View>
        <Icon name="chevron-right" size={18} color={colors.disabled} />
      </>
    </TouchableRipple>
  )

  return (
    <Portal>
      <Dialog
        visible={visible}
        onDismiss={handleDismiss}
        style={[targetDialogStyles.dialog, { backgroundColor: colors.surface || '#222426' }]}>
        <View
          style={[
            targetDialogStyles.header,
            { backgroundColor: colors.card || '#2a2b2e', borderBottomColor: colors.border || '#333' },
          ]}>
          {step === 'club' ? (
            <TouchableRipple
              onPress={() => setStep('target')}
              style={[targetDialogStyles.headerIcon, targetDialogStyles.iconButton]}>
              <Icon name="arrow-left" size={18} color={colors.text} />
            </TouchableRipple>
          ) : (
            <Icon name="share-2" size={18} color={colors.primary || '#d32f2f'} style={targetDialogStyles.headerIcon} />
          )}
          <Text style={[targetDialogStyles.headerTitle, { color: colors.text, fontSize: fontSizes.h3 }]}>
            {step === 'target' ? (t('share.title') || 'Sdílet do Nyxu') : (t('share.chooseClub') || 'Vyberte klub')}
          </Text>
          <TouchableRipple onPress={handleDismiss} style={targetDialogStyles.iconButton}>
            <Icon name="x" size={18} color={colors.disabled} />
          </TouchableRipple>
        </View>
        <Dialog.Content style={targetDialogStyles.content}>
          {step === 'target' ? (
            <View>
              <SharePreviewBox sharedData={sharedData} theme={theme} />
              {renderTargetRow('message-square', colors.primary || '#d32f2f', t('share.toClub') || 'Do klubu', t('share.toClubDesc') || 'Vybrat diskuzi', () => setStep('club'))}
              {renderTargetRow('mail', colors.secondary || '#4dabf7', t('share.toMail') || 'Do pošty', t('share.toMailDesc') || 'Nová zpráva', () => onSelectDestination({ type: 'mail' }, sharedData))}
            </View>
          ) : (
            <ErrorBoundary>
              <ShareClubPicker
                nyx={nyx}
                theme={theme}
                onSelectClub={club => {
                  setStep('target')
                  onSelectDestination({ type: 'discussion', discussionId: club.id }, sharedData)
                }}
              />
            </ErrorBoundary>
          )}
        </Dialog.Content>
        <Dialog.Actions style={targetDialogStyles.actions}>
          {step === 'club' ? (
            <Button onPress={() => setStep('target')} color={colors.disabled}>{t('back') || 'Zpět'}</Button>
          ) : (
            <Button onPress={handleDismiss} color={colors.disabled}>{t('cancel') || 'Zrušit'}</Button>
          )}
        </Dialog.Actions>
      </Dialog>
    </Portal>
  )
}

const styles = StyleSheet.create({
  target: { padding: 12, marginBottom: 8 },
  targetIcon: { marginRight: 12 },
  targetText: { flex: 1 },
  targetTitle: { fontWeight: 'bold' },
  targetDescription: { marginTop: 2 },
})
