import React, { useEffect, useState } from 'react'
import { AppState, Linking, StyleSheet, View } from 'react-native'
import { Dialog, Portal, Text } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import { ButtonComponent } from './ButtonComponent'
import {
  checkAndRecordRatingPrompt,
  recordRatingPromptAction,
  navigationRef,
  Styling,
  t,
  useTheme,
  type RatingAction,
} from '../lib'

const PLAY_STORE_URL = 'market://details?id=net.b3da.nnn'
const PLAY_STORE_WEB_URL = 'https://play.google.com/store/apps/details?id=net.b3da.nnn'

export const RatingPromptComponent = () => {
  const theme = useTheme()
  const [isVisible, setIsVisible] = useState(false)
  const {
    colors,
    metrics: { blocks, fontSizes },
    roundness,
  } = theme

  useEffect(() => {
    if (isVisible) return
    let active = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const scheduleCheck = () => {
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        if (AppState.currentState && AppState.currentState !== 'active') return
        void checkAndRecordRatingPrompt().then(shouldShow => {
          if (active && shouldShow) setIsVisible(true)
        }).catch(error => console.warn(error))
      }, 700)
    }
    scheduleCheck()
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') scheduleCheck()
    })
    return () => {
      active = false
      if (timer) clearTimeout(timer)
      subscription.remove()
    }
  }, [isVisible])

  const closeWithAction = async (action: RatingAction) => {
    setIsVisible(false)
    await recordRatingPromptAction(action).catch(error => console.warn(error))
  }

  const handleRate = async () => {
    await closeWithAction('gplay')
    Linking.openURL(PLAY_STORE_URL).catch(() => Linking.openURL(PLAY_STORE_WEB_URL).catch(() => null))
  }

  const handleSupport = async () => {
    await closeWithAction('support')
    if (navigationRef.isReady()) navigationRef.navigate('support')
  }

  const handleLater = () => closeWithAction('later')

  if (!isVisible) return null

  const btnTextColor = theme.dark ? '#000' : '#fff'

  return (
    <Portal>
      <Dialog
        visible={isVisible}
        onDismiss={handleLater}
        style={{
          backgroundColor: colors.surface,
          borderRadius: roundness,
          marginHorizontal: blocks.medium,
        }}>
        <View
          style={[
            Styling.groups.flexRowCentered,
            { paddingHorizontal: blocks.large, paddingTop: blocks.large, paddingBottom: blocks.small },
          ]}>
          <Icon name={'star'} size={fontSizes.h1} color={colors.primary} style={{ marginRight: blocks.medium }} />
          <Text style={[styles.title, { fontSize: fontSizes.h3, color: colors.text }]}>
            {t('ratingPrompt.title')}
          </Text>
        </View>
        <Dialog.Content style={{ paddingHorizontal: blocks.large, paddingBottom: blocks.medium }}>
          <Text style={[styles.message, { fontSize: fontSizes.p, color: colors.text }]}>
            {t('ratingPrompt.message')}
          </Text>
        </Dialog.Content>
        <Dialog.Actions
          style={[styles.actions, { paddingHorizontal: blocks.large, paddingBottom: blocks.medium }]}>
          <ButtonComponent
            label={t('ratingPrompt.rate')}
            icon={'external-link'}
            theme={theme}
            borderRadius={roundness}
            color={btnTextColor}
            backgroundColor={colors.primary}
            fontSize={fontSizes.p}
            lineHeight={42}
            marginBottom={blocks.small}
            onPress={handleRate}
          />
          <ButtonComponent
            label={t('ratingPrompt.support')}
            icon={'heart'}
            theme={theme}
            borderRadius={roundness}
            color={colors.primary}
            borderColor={colors.primary}
            borderWidth={1}
            fontSize={fontSizes.p}
            lineHeight={42}
            marginBottom={blocks.small}
            onPress={handleSupport}
          />
          <ButtonComponent
            label={t('ratingPrompt.later')}
            theme={theme}
            borderRadius={roundness}
            color={colors.faded}
            fontSize={fontSizes.p}
            lineHeight={36}
            onPress={handleLater}
          />
        </Dialog.Actions>
      </Dialog>
    </Portal>
  )
}

const styles = StyleSheet.create({
  title: { fontWeight: '700', flex: 1 },
  message: { lineHeight: 22, opacity: 0.9 },
  actions: { flexDirection: 'column', alignItems: 'stretch' },
})
