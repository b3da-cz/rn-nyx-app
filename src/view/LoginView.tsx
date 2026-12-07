import React, { Component } from 'react'
import { Image, View, Linking, LayoutAnimation, ToastAndroid } from 'react-native'
import { Text, TextInput, TouchableRipple } from 'react-native-paper'
import Clipboard from '@react-native-clipboard/clipboard'
import DeviceInfo from 'react-native-device-info'
import { ButtonComponent, TOSComponent, TutorialComponent } from '../component'
import { isGplayTestUsername, t, Theme } from '../lib'
import { useSessionClient } from '../lib/SessionClientContext'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectSessionPhase } from '../store/session'
import { confirmSession, requestLogin } from '../store/sessionActions'
import { ImageRipple } from '../component/ripple/ImageRipple'

type Props = {
  theme: Theme
  confirmationCode?: string
  confirmationUsername?: string
  isSubmitting: boolean
  onUsername: (username: string, testToken?: string) => void
  onLogin: () => void
}
type State = {
  username: string
  submittedUsername: string
  token: string
  askTestToken: boolean
  areTOSConfirmed: boolean
  isTutorialDone: boolean
}
class LoginForm extends Component<Props> {
  state: Readonly<State>
  constructor(props) {
    super(props)
    this.state = {
      username: '',
      submittedUsername: '',
      token: '',
      askTestToken: false,
      areTOSConfirmed: false,
      isTutorialDone: false,
    }
  }

  confirmUsername() {
    const username = this.state.username
    if (isGplayTestUsername(username)) {
      this.setState({ submittedUsername: username, askTestToken: true })
      return
    }
    this.setState({ submittedUsername: username, askTestToken: false, token: '' })
    this.props.onUsername(username)
  }

  loginWithTestToken() {
    this.props.onUsername(this.state.username, this.state.token.trim())
  }

  render() {
    const { username, submittedUsername, token, askTestToken, areTOSConfirmed, isTutorialDone } = this.state
    const { confirmationCode, confirmationUsername, isSubmitting, theme } = this.props
    const linkedAppsUrl = `https://nyx.cz/profile/${encodeURIComponent(confirmationUsername?.toUpperCase() || '')}/settings/linked-apps`
    const isUsernameFilledIn = username && username.length > 0
    const showTestToken =
      askTestToken &&
      isGplayTestUsername(username) &&
      submittedUsername.trim().toLowerCase() === username.trim().toLowerCase()
    const canSubmit = !isSubmitting && (showTestToken ? token.trim().length > 0 : !!isUsernameFilledIn)
    if (!theme) {
      return null
    }
    if (!areTOSConfirmed) {
      return (
        <TOSComponent
          theme={theme}
          onConfirm={() => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.linear)
            this.setState({ areTOSConfirmed: true })
          }}
        />
      )
    }
    if (!isTutorialDone) {
      return (
        <TutorialComponent
          theme={theme}
          onConfirm={() => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.linear)
            this.setState({ isTutorialDone: true })
          }}
        />
      )
    }
    return (
      <View style={{ backgroundColor: theme.colors.row, flex: 1 }}>
        <View
          style={{
            backgroundColor: theme.colors.background,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: 5,
            paddingBottom: 5,
          }}>
          <TouchableRipple
            rippleColor={theme.colors.ripple}
            onPress={() => Linking.openURL('https://github.com/b3da-cz/rn-nyx-app').catch(() => null)}>
            <View>
              <Text style={{ fontSize: theme.metrics.fontSizes.h1 }}>{t('app')}</Text>
              <Text style={{ fontSize: theme.metrics.fontSizes.small }}>{`v${DeviceInfo.getVersion()}`}</Text>
            </View>
          </TouchableRipple>
          <ImageRipple
            onPress={() =>
              Linking.openURL(
                confirmationCode && confirmationCode.length > 0
                  ? linkedAppsUrl
                  : 'https://nyx.cz',
              ).catch(() => null)
            }>
            <Image
              style={{
                width: 50,
                height: 50,
                margin: theme.metrics.blocks.medium,
                opacity: 0.5,
              }}
              resizeMode={'contain'}
              source={require('../../assets/nyx.png')}
            />
          </ImageRipple>
        </View>
        {confirmationCode && confirmationCode.length > 0 ? (
          <View>
            <View
              style={{
                marginTop: theme.metrics.blocks.medium,
                marginHorizontal: theme.metrics.blocks.medium,
              }}>
              <Text
                onPress={() =>
                  Linking.openURL(linkedAppsUrl).catch(
                    () => null,
                  )
                }
                style={{ padding: theme.metrics.blocks.large, fontSize: theme.metrics.fontSizes.h3 }}>
                {t('profile.login.message')}
              </Text>
              <Text
                onPress={() => {
                  Clipboard.setString(confirmationCode)
                  ToastAndroid.showWithGravity(t('coppied'), ToastAndroid.LONG, ToastAndroid.BOTTOM)
                }}
                style={{
                  padding: theme.metrics.blocks.large,
                  fontSize: theme.metrics.fontSizes.h1,
                  fontFamily: 'monospace',
                }}>
                {`"${confirmationCode}"`}
              </Text>
            </View>
            <ButtonComponent
              label={t('ok')}
              textAlign={'center'}
              borderWidth={1}
              theme={theme}
              borderColor={theme.colors.primary}
              backgroundColor={theme.colors.background}
              color={theme.colors.primary}
              fontSize={theme.metrics.fontSizes.h1}
              marginTop={theme.metrics.blocks.medium}
              marginHorizontal={theme.metrics.blocks.medium}
              width={theme.metrics.screen.width - theme.metrics.blocks.medium * 2}
              isDisabled={isSubmitting}
              onPress={this.props.onLogin}
            />
          </View>
        ) : (
          <View>
            <TextInput
              style={{
                color: theme.colors.text,
                marginTop: theme.metrics.blocks.medium,
                marginHorizontal: theme.metrics.blocks.medium,
              }}
              editable={!isSubmitting}
              placeholder={t('username')}
              onChangeText={val => this.setState({ username: val })}
              value={`${username}`}
            />
            {showTestToken && (
              <TextInput
                style={{
                  color: theme.colors.text,
                  marginTop: theme.metrics.blocks.medium,
                  marginHorizontal: theme.metrics.blocks.medium,
                }}
                editable={!isSubmitting}
                secureTextEntry
                placeholder={t('profile.login.token')}
                autoCapitalize={'none'}
                autoCorrect={false}
                onChangeText={val => this.setState({ token: val })}
                value={`${token}`}
              />
            )}
            <ButtonComponent
              isDisabled={!canSubmit}
              label={t('profile.login.do')}
              textAlign={'center'}
              borderWidth={1}
              theme={theme}
              borderColor={canSubmit ? theme.colors.primary : theme.colors.background}
              backgroundColor={theme.colors.background}
              color={canSubmit ? theme.colors.primary : theme.colors.disabled}
              fontSize={theme.metrics.fontSizes.h1}
              marginTop={theme.metrics.blocks.medium}
              marginHorizontal={theme.metrics.blocks.medium}
              width={theme.metrics.screen.width - theme.metrics.blocks.medium * 2}
              onPress={() => (showTestToken ? this.loginWithTestToken() : this.confirmUsername())}
            />
          </View>
        )}
      </View>
    )
  }
}

export function LoginView({ theme }: { theme: Theme }) {
  const dispatch = useAppDispatch()
  const phase = useAppSelector(selectSessionPhase)
  const nyx = useSessionClient()
  const confirmation = phase === 'confirmation' || phase === 'confirming'
  const auth = confirmation ? nyx?.api.getAuth() : undefined
  return (
    <LoginForm
      theme={theme}
      confirmationCode={auth?.confirmationCode}
      confirmationUsername={auth?.username}
      isSubmitting={phase === 'requesting' || phase === 'confirming'}
      onUsername={(username, testToken) => { void dispatch(requestLogin(username, testToken)) }}
      onLogin={() => { void dispatch(confirmSession()) }}
    />
  )
}
