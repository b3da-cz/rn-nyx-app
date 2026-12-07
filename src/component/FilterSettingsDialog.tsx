import React, { Component } from 'react'
import { LayoutAnimation, ScrollView, StyleSheet, View } from 'react-native'
import { Dialog, FAB, Text, TextInput, IconButton } from 'react-native-paper'
import { androidStackBottomInset, SafeBottom, UserRowComponent } from '../component'
import { LayoutAnimConf, Styling, t, useTheme, type Nyx, type Theme } from '../lib'
import { useSessionClient } from '../lib/SessionClientContext'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectBlockedUsers, selectFilters } from '../store/settings'
import { saveFilters } from '../store/settingsActions'
import type { AppDispatch } from '../store/store'
import { filterFormStyles } from './filterFormStyles'

type Props = {
  dispatch: AppDispatch
  nyx?: Nyx
  theme: Theme
  filters: string[]
  blockedUsers: string[]
}
type State = {
  isDialogVisible: boolean
  isFetching: boolean
  phrase: string
  filters: string[]
  usernameToFind: string
  blockedUsers: string[]
  users: any[]
}

class FilterDialog extends Component<Props> {
  saving = false
  state: State
  constructor(props) {
    super(props)
    this.state = {
      isDialogVisible: false,
      isFetching: false,
      phrase: '',
      filters: [],
      usernameToFind: '',
      blockedUsers: [],
      users: [],
    }
  }

  showDialog() {
    this.setState({
      isDialogVisible: true,
      filters: this.props.filters,
      blockedUsers: this.props.blockedUsers,
    })
  }

  async searchUsername(phrase) {
    this.setState({ isFetching: true, usernameToFind: phrase })
    const res = await this.props.nyx?.api.search(phrase, false, true)
    LayoutAnimation.configureNext(LayoutAnimConf.easeInEaseOut)
    if (res?.exact) {
      this.setState({ isFetching: false, users: [...res.exact, ...(res.friends || []), ...(res.others || [])] })
    } else if (!phrase || phrase?.length === 0) {
      this.setState({ isFetching: false, users: [] })
    }
  }

  async blockUser(username) {
    LayoutAnimation.configureNext(LayoutAnimConf.easeInEaseOut)
    this.setState({
      blockedUsers: Array.from(new Set([...this.state.blockedUsers, username])),
      users: [],
      usernameToFind: '',
    })
  }

  async unblockUser(username) {
    LayoutAnimation.configureNext(LayoutAnimConf.easeInEaseOut)
    this.setState({ blockedUsers: this.state.blockedUsers.filter(u => u !== username) })
  }

  async addFilter(phrase) {
    if (!phrase || phrase?.length === 0) {
      return
    }
    LayoutAnimation.configureNext(LayoutAnimConf.easeInEaseOut)
    this.setState({ filters: Array.from(new Set([...this.state.filters, phrase])), phrase: '' })
  }

  async removeFilter(phrase) {
    LayoutAnimation.configureNext(LayoutAnimConf.easeInEaseOut)
    this.setState({ filters: this.state.filters.filter(u => u !== phrase) })
  }

  async onUpdate() {
    if (this.saving) return
    this.saving = true
    const { filters, blockedUsers } = this.state
    try {
      if (await this.props.dispatch(saveFilters(filters, blockedUsers))) {
        this.setState({ isDialogVisible: false })
      }
    } finally {
      this.saving = false
    }
  }

  render() {
    const { colors } = this.props.theme
    const { isDialogVisible, phrase, users, blockedUsers, filters, usernameToFind } = this.state
    return (
      <SafeBottom min={androidStackBottomInset}>
        {insetBottom => (
      <View
        style={[
          styles.container,
          {
            bottom: insetBottom,
            height: isDialogVisible ? '100%' : 100,
            left: isDialogVisible ? 0 : undefined,
          },
        ]}>
        <Dialog visible={isDialogVisible} onDismiss={() => this.onUpdate()} style={Styling.groups.dialogMargin}>
          <Dialog.ScrollArea style={Styling.groups.dialogPadding}>
            <ScrollView keyboardDismissMode={'on-drag'} keyboardShouldPersistTaps={'always'}>
              <View>
                <View style={Styling.groups.flexRowSpbCentered}>
                  <TextInput
                    numberOfLines={1}
                    textAlignVertical={'center'}
                    selectionColor={colors.primary}
                    onChangeText={val => this.setState({ phrase: val })}
                    value={`${phrase}`}
                    placeholder={`${t('filter.title')} ..`}
                    style={[filterFormStyles.input, styles.phraseInput]}
                  />
                  <IconButton icon={'play'} onPress={() => this.addFilter(phrase)} rippleColor={colors.ripple} />
                </View>
                <Text style={styles.sectionLabel}>
                  {t('filter.phrases')} {filters?.length === 0 && `[${t('empty')}]`}
                </Text>
                {filters?.length > 0 &&
                  filters.map((f, i) => (
                    <UserRowComponent
                      key={`${f}-${i}`}
                      user={{ username: f }}
                      withIcon={false}
                      onPress={() => this.removeFilter(f)}
                    />
                  ))}
              </View>
              <View>
                <TextInput
                  numberOfLines={1}
                  textAlignVertical={'center'}
                  selectionColor={colors.primary}
                  onChangeText={val => this.searchUsername(val)}
                  value={`${usernameToFind}`}
                  placeholder={`${t('username')} ..`}
                  style={filterFormStyles.input}
                />
                <Text style={styles.sectionLabel}>
                  {t('filter.users')} {blockedUsers?.length === 0 && `[${t('empty')}]`}
                </Text>
                {users?.length > 0 &&
                  users.map(u => (
                    <UserRowComponent key={u.username} user={u} onPress={() => this.blockUser(u.username)} />
                  ))}
                {blockedUsers?.length > 0 &&
                  blockedUsers.map(u => (
                    <UserRowComponent key={u} user={{ username: u }} onPress={() => this.unblockUser(u)} />
                  ))}
              </View>
            </ScrollView>
          </Dialog.ScrollArea>
        </Dialog>
        <FAB
          style={[Styling.groups.fabDialogFilter, { backgroundColor: colors.primary }]}
          icon={'filter'}
          visible={!isDialogVisible}
          onPress={() => this.showDialog()}
        />
      </View>
        )}
      </SafeBottom>
    )
  }
}

export function FilterSettingsDialog() {
  const dispatch = useAppDispatch()
  const nyx = useSessionClient()
  const theme = useTheme()
  const filters = useAppSelector(selectFilters)
  const blockedUsers = useAppSelector(selectBlockedUsers)
  return <FilterDialog {...{ dispatch, nyx, theme, filters, blockedUsers }} />
}

const styles = StyleSheet.create({
  container: { position: 'absolute', right: 0 },
  phraseInput: { width: '85%' },
  sectionLabel: { marginBottom: 5 },
})
