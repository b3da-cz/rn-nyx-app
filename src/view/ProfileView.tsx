import React, { Component } from 'react'
import { InteractionManager, LayoutAnimation, RefreshControl, ScrollView, View } from 'react-native'
import { Text } from 'react-native-paper'
import {
  ProfileActionsComponent,
  PurchasedSupportItemsComponent,
  SectionHeaderComponent,
  UserIconComponent,
  UserRowComponent,
} from '../component'
import { formatDate, Nyx, Styling, t, Theme, LayoutAnimConf, useTheme } from '../lib'
import { profileStyles as styles } from '../component/profileStyles'
import { useSessionClient } from '../lib/SessionClientContext'
import { useAppSelector } from '../store/hooks'
import { selectSettings } from '../store/settings'

type Props = {
  navigation: any
  nyx?: Nyx
  theme: Theme
  isLlmEnabled: boolean
}
type State = {
  isFetching: boolean
  activeFriends: any[]
  containerWidth: number
  userInfoWidth: number
}
export function ProfileView({ navigation }: Pick<Props, 'navigation'>) {
  const nyx = useSessionClient()
  const theme = useTheme()
  const isLlmEnabled = useAppSelector(state => !!selectSettings(state).isLlmEnabled)
  return <ProfileContent navigation={navigation} nyx={nyx} theme={theme} isLlmEnabled={isLlmEnabled} />
}

class ProfileContent extends Component<Props> {
  state: Readonly<State>
  navFocusListener?: Function
  navTabPressListener?: Function
  scheduledLoad?: ReturnType<typeof InteractionManager.runAfterInteractions>
  isUnmounted = false
  lastFetchAt = 0
  constructor(props) {
    super(props)
    this.state = {
      isFetching: false,
      activeFriends: [],
      containerWidth: 0,
      userInfoWidth: 0,
    }
  }

  componentDidMount() {
    this.isUnmounted = false
    this.navFocusListener = this.props.navigation?.addListener?.('focus', () => {
      this.scheduleLoad()
    })
    this.navTabPressListener = this.props.navigation?.getParent?.()?.addListener?.('tabPress', () => {
      const isFocused =
        typeof this.props.navigation?.isFocused === 'function' ? this.props.navigation.isFocused() : true
      if (isFocused && !this.state.isFetching) {
        this.getActiveFriends()
      }
    })
    this.scheduleLoad()
  }

  scheduleLoad(force = false) {
    this.scheduledLoad?.cancel()
    this.scheduledLoad = InteractionManager.runAfterInteractions(() => {
      if (this.isUnmounted) {
        return
      }
      const isFocused =
        typeof this.props.navigation?.isFocused === 'function' ? this.props.navigation.isFocused() : true
      if (!isFocused) {
        return
      }
      const hasFriends = this.state.activeFriends?.length > 0
      const now = Date.now()
      if (!force && hasFriends && this.lastFetchAt > 0 && now - this.lastFetchAt < 60000) {
        return
      }
      if (!this.state.isFetching) {
        this.getActiveFriends()
      }
    })
  }

  componentWillUnmount() {
    this.isUnmounted = true
    this.scheduledLoad?.cancel()
    if (this.navFocusListener) {
      this.navFocusListener()
    }
    if (this.navTabPressListener) {
      this.navTabPressListener()
    }
  }

  async getActiveFriends(isAnimated = false) {
    this.setState({ isFetching: true })
    const res = await this.props.nyx?.api.getContext().catch(() => undefined)
    if (this.isUnmounted) {
      return
    }
    this.lastFetchAt = Date.now()
    if (isAnimated) {
      LayoutAnimation.configureNext(LayoutAnimConf.easeInEaseOut)
    }
    this.setState({ isFetching: false, activeFriends: res?.active_friends || [] })
  }

  render() {
    const { navigation, nyx, theme, isLlmEnabled } = this.props
    const { activeFriends } = this.state
    const username = nyx?.api.getAuth().username ?? ''
    return (
      <View style={[styles.screen, { backgroundColor: theme.colors.background, padding: theme.metrics.blocks.medium }]}>
        <View
          onLayout={e => this.setState({ containerWidth: e.nativeEvent.layout.width })}
          style={[Styling.groups.flexRowCentered, { paddingVertical: theme.metrics.blocks.xlarge }]}>
          <View
            onLayout={e => this.setState({ userInfoWidth: e.nativeEvent.layout.width })}
            style={Styling.groups.flexRowCentered}>
            <UserIconComponent username={username} marginRight={10} />
            <View>
              <Text style={{ backgroundColor: theme.colors.background, fontSize: theme.metrics.fontSizes.h1 }}>
                {username}
              </Text>
              <Text style={[styles.version, { fontSize: theme.metrics.fontSizes.small }]}>{`v${nyx?.appVersion}`}</Text>
            </View>
          </View>
          <ProfileActionsComponent
            navigation={navigation}
            theme={theme}
            isLlmEnabled={isLlmEnabled}
            availableWidth={
              this.state.containerWidth > 0 && this.state.userInfoWidth > 0
                ? this.state.containerWidth - this.state.userInfoWidth - 10
                : undefined
            }
          />
        </View>
        <PurchasedSupportItemsComponent navigation={navigation} theme={theme} />
        <View>
          <SectionHeaderComponent title={t('friends')} backgroundColor={theme.colors.tertiary} />
        </View>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          style={{ backgroundColor: theme.colors.background }}
          refreshControl={
            <RefreshControl refreshing={this.state.isFetching} onRefresh={() => this.getActiveFriends(true)} />
          }>
          {activeFriends?.length === 0 && (
            <SectionHeaderComponent title={t('empty')} backgroundColor={theme.colors.surface} />
          )}
          {activeFriends?.length > 0 &&
            activeFriends.map(u => (
              <UserRowComponent
                key={`${u.username}-${u.last_activity}`}
                user={u}
                extraText={`${u.location?.length > 0 ? u.location.substr(0, 20) : '...'} | ${
                  u.last_access_method
                } | ${formatDate(u.last_activity).substr(12)}`}
                theme={theme}
                isPressable={false}
              />
            ))}
        </ScrollView>
        {/*<MessageBoxDialog*/}
        {/*  ref={r => (this.refMsgBoxDialog = r)}*/}
        {/*  nyx={this.nyx}*/}
        {/*  params={{ isGitIssue: true }}*/}
        {/*  fabBackgroundColor={theme.colors.tertiary}*/}
        {/*  fabIcon={'github'}*/}
        {/*  fabTopPosition={0}*/}
        {/*  isVisible={false}*/}
        {/*  onSend={() => null}*/}
        {/*/>*/}
      </View>
    )
  }
}
