import React, { Component } from 'react'
import { FlatList, TextInput, View } from 'react-native'
import { Button, Dialog, FAB, Portal, Text, TouchableRipple } from 'react-native-paper'
import { useIsFocused } from '@react-navigation/native'
import Icon from 'react-native-vector-icons/Feather'
import { FetchProgressComponent, PostComponent } from '../component'
import { confirm, createCustomReminderList, deleteCustomReminderList, formatTimestamp, galleryImagesFromPosts, resolveFetchProgressMode, t, toGalleryImages } from '../lib'
import type { CustomReminderList, Nyx, Theme } from '../lib'
import { useListFocus } from '../discussions/useListFocus'
import { showGallery } from '../routes/showGallery'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectSettings } from '../store/settings'
import { selectCustomLists, selectFeed, type emptyFeed } from '../store/feeds'
import { loadReminders, removeReminder } from '../store/reminderActions'
import type { AppDispatch } from '../store/store'
import { useSessionClient } from '../lib/SessionClientContext'
import { useTheme } from '../lib/Theme'

type TabType = 'mail' | 'discussions' | 'custom'
type Props = {
  navigation: any
  dispatch: AppDispatch
  nyx: Nyx
  theme: Theme
  isFocused: boolean
  progressMode: ReturnType<typeof resolveFetchProgressMode>
  isBottomTabs: boolean
  bookmarks: typeof emptyFeed
  mail: typeof emptyFeed
  customLists: CustomReminderList[]
}
type State = { activeTab: TabType; isCreateDialogOpen: boolean; newListName: string }

class RemindersContent extends Component<Props, State> {
  state: State = { activeTab: 'mail', isCreateDialogOpen: false, newListName: '' }

  getReminders() {
    const { dispatch, nyx, theme } = this.props
    const fontSize = theme.metrics.fontSizes.p
    void dispatch(loadReminders(nyx, fontSize, 'bookmarks'))
    void dispatch(loadReminders(nyx, fontSize, 'reminderMail'))
  }

  showPost(discussionId: number, postId: number) {
    this.props.navigation.push('discussion', { discussionId, postId })
  }

  showImages(image: any) {
    const { dispatch, navigation, theme, mail, bookmarks } = this.props
    const { images, imgIndex } = toGalleryImages(image, galleryImagesFromPosts([...mail.items, ...bookmarks.items]))
    showGallery(dispatch, navigation, {
      images, imgIndex, source: { type: 'feeds', keys: ['reminderMail', 'bookmarks'], fontSize: theme.metrics.fontSizes.p },
    }, image)
  }

  async onCreateList() {
    const name = this.state.newListName.trim()
    if (!name) return
    this.setState({ isCreateDialogOpen: false, newListName: '' })
    await createCustomReminderList(name).catch(error => console.warn(error))
  }

  async onDeleteList(listId: string) {
    const ok = await confirm(
      t('reminders.deleteList') || 'Smazat seznam',
      t('reminders.deleteListConfirm') || 'Opravdu chcete smazat tento seznam?',
    )
    if (ok) await deleteCustomReminderList(listId)
  }

  renderTabs() {
    const theme = this.props.theme
    const colors = theme?.colors || ({} as any)
    const fontSizes = theme?.metrics?.fontSizes || { p: 14 }
    const tabs: { key: TabType; label: string; count: number }[] = [
      {
        key: 'mail',
        label: t('reminders.tabMail') || 'Pošta',
        count: this.props.mail.items?.length || 0,
      },
      {
        key: 'discussions',
        label: t('reminders.tabDiscussions') || 'Diskuze',
        count: this.props.bookmarks.items?.length || 0,
      },
      {
        key: 'custom',
        label: t('reminders.tabCustom') || 'Vlastní',
        count: this.props.customLists?.length || 0,
      },
    ]

    return (
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: colors.row || colors.card || '#1a1b1d',
          borderLeftWidth: 3,
          borderColor: colors.primary || '#d32f2f',
          marginBottom: 0,
        }}>
        {tabs.map((tab, index) => {
          const isSelected = this.state.activeTab === tab.key
          return (
            <TouchableRipple
              key={tab.key}
              onPress={() => this.setState({ activeTab: tab.key })}
              rippleColor={colors.ripple}
              style={{
                flex: 1,
                minHeight: 44,
                alignItems: 'center',
                justifyContent: 'center',
                paddingVertical: 10,
                paddingHorizontal: 4,
                backgroundColor: isSelected ? (colors.card || '#2a2b2e') : colors.transparent,
                borderRightWidth: index < tabs.length - 1 ? 1 : 0,
                borderColor: colors.border || '#333',
              }}>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: fontSizes.small,
                  fontWeight: isSelected ? '700' : '400',
                  color: isSelected ? colors.text : (colors.faded || '#888'),
                  textAlign: 'center',
                }}>
                {`${tab.label}${tab.count > 0 ? ` (${tab.count})` : ''}`}
              </Text>
            </TouchableRipple>
          )
        })}
      </View>
    )
  }

  renderCustomListRow(item: CustomReminderList) {
    const theme = this.props.theme
    const colors = theme?.colors || ({} as any)
    const fontSizes = theme?.metrics?.fontSizes || { h3: 16, p: 14, small: 12 }
    const count = item.posts?.length || 0

    return (
      <TouchableRipple
        key={item.id}
        onPress={() =>
          this.props.navigation.push('customReminderList', {
            listId: item.id,
            listName: item.name,
          })
        }
        rippleColor={colors.ripple}
        style={{
          backgroundColor: colors.card || '#2a2b2e',
          paddingVertical: 10,
          paddingHorizontal: 12,
          marginBottom: 2,
          borderRadius: 0,
          borderLeftWidth: 3,
          borderLeftColor: colors.secondary || '#4dabf7',
          flexDirection: 'row',
          alignItems: 'center',
        }}>
        <>
          <View style={{ flex: 1 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 4,
              }}>
              <Text
                style={{
                  fontSize: fontSizes.h3,
                  fontWeight: '700',
                  color: colors.text,
                  flex: 1,
                  marginRight: 8,
                }}
                numberOfLines={1}>
                {item.name}
              </Text>
              <View
                style={{
                  backgroundColor: colors.surface || '#333',
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderRadius: 10,
                }}>
                <Text
                  style={{
                    fontSize: fontSizes.small,
                    color: colors.secondary || '#4dabf7',
                    fontWeight: '600',
                  }}>
                  {count} {count === 1 ? 'příspěvek' : count >= 2 && count <= 4 ? 'příspěvky' : 'příspěvků'}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 }}>
              <Text style={{ fontSize: fontSizes.small - 1, color: colors.faded || '#888' }}>
                {t('reminders.created') || 'Vytvořeno'}: {formatTimestamp(item.createdAt)}
              </Text>
              <Text style={{ fontSize: fontSizes.small - 1, color: colors.faded || '#888' }}>
                {t('reminders.updated') || 'Upraveno'}: {formatTimestamp(item.updatedAt)}
              </Text>
            </View>
          </View>
          <Icon name="chevron-right" size={20} color={colors.faded || '#888'} style={{ marginLeft: 6 }} />
        </>
      </TouchableRipple>
    )
  }

  render() {
    const theme = this.props.theme
    const colors = theme?.colors || ({} as any)
    const fontSizes = theme?.metrics?.fontSizes || { h3: 16, p: 14, small: 12 }
    const { activeTab } = this.state
    const { progressMode, isBottomTabs } = this.props

    const feed = activeTab === 'mail' ? this.props.mail : this.props.bookmarks
    const currentPosts = feed.items
    const listEmpty = activeTab === 'custom' ? this.props.customLists.length === 0 : currentPosts.length === 0

    const loadSteps = feed.progress?.steps || []
    const showProgress = progressMode !== 'off' && feed.fetching
    const loadActive = showProgress && loadSteps.length > 0 && activeTab !== 'custom'

    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {this.renderTabs()}

        {loadActive && !listEmpty && (
          <FetchProgressComponent
            progress={feed.progress}
            fill={false}
            detailed={progressMode === 'detailed'}
          />
        )}

        {activeTab === 'custom' ? (
          <FlatList
            data={this.props.customLists}
            keyExtractor={item => item.id}
            extraData={theme}
            style={{ flex: 1 }}
            contentContainerStyle={
              listEmpty
                ? { flexGrow: 1 }
                : { paddingBottom: (isBottomTabs ? 45 : 0) + 70 }
            }
            ListEmptyComponent={
              <View
                style={{
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 24,
                }}>
                <Icon name="bookmark" size={48} color={colors.secondary || '#4dabf7'} style={{ marginBottom: 12 }} />
                <Text
                  style={{
                    color: colors.text,
                    fontSize: fontSizes.h3,
                    fontWeight: '700',
                    textAlign: 'center',
                    marginBottom: 6,
                  }}>
                  {t('reminders.customEmpty') || 'Zatím nemáte žádný vlastní seznam'}
                </Text>
                <Text
                  style={{
                    color: colors.faded || '#888',
                    fontSize: fontSizes.p,
                    textAlign: 'center',
                  }}>
                  {t('reminders.customEmptyDesc') ||
                    'Klepněte na tlačítko + níže pro vytvoření nového seznamu'}
                </Text>
              </View>
            }
            renderItem={({ item }) => this.renderCustomListRow(item)}
          />
        ) : (
          <FlatList
            data={currentPosts}
            keyExtractor={item => String(item.id)}
            extraData={theme}
            initialNumToRender={20}
            refreshing={feed.fetching && !showProgress}
            onRefresh={() => this.getReminders()}
            style={{ flex: 1 }}
            contentContainerStyle={listEmpty ? { flexGrow: 1 } : undefined}
            ListEmptyComponent={
              showProgress ? (
                <FetchProgressComponent
                  progress={feed.progress}
                  fill
                  detailed={progressMode === 'detailed'}
                />
              ) : (
                <View
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 24,
                  }}>
                  <Icon name="bell-off" size={48} color={colors.faded || '#888'} style={{ marginBottom: 12 }} />
                  <Text
                    style={{
                      color: colors.text,
                      fontSize: fontSizes.h3,
                      fontWeight: '700',
                      textAlign: 'center',
                    }}>
                    {activeTab === 'mail'
                      ? 'Žádné upomínky v poště'
                      : 'Žádné upomínky v diskuzích'}
                  </Text>
                </View>
              )
            }
            renderItem={({ item }) => (
              <PostComponent
                key={item.id}
                post={item}
                nyx={this.props.nyx}
                isHeaderInteractive={false}
                isReply={false}
                isUnread={item.new}
                isHeaderPressable={item.discussion_id > 0}
                mailMode={activeTab === 'mail' || item.location === 'mail'}
                onHeaderPress={() => (item.discussion_id > 0 ? this.showPost(item.discussion_id, item.id) : null)}
                onDiscussionDetailShow={(discussionId, postId) => this.showPost(discussionId, postId)}
                onImage={image => this.showImages(image)}
                onReminder={post => this.props.dispatch(removeReminder(this.props.nyx, activeTab === 'mail' ? 'reminderMail' : 'bookmarks', post.id))}
              />
            )}
          />
        )}

        {/* FAB on Custom Tab */}
        {this.props.isFocused && activeTab === 'custom' && (
          <FAB
            icon="plus"
            color="#FFFFFF"
            visible={this.props.isFocused && activeTab === 'custom'}
            style={{
              position: 'absolute',
              margin: 16,
              right: 0,
              bottom: 0,
              backgroundColor: colors.primary || '#d32f2f',
            }}
            onPress={() => this.setState({ isCreateDialogOpen: true, newListName: '' })}
          />
        )}

        {/* Dialog to create a new custom list */}
        <Portal>
          <Dialog
            visible={this.state.isCreateDialogOpen}
            onDismiss={() => this.setState({ isCreateDialogOpen: false })}
            style={{
              backgroundColor: colors.surface || '#222426',
              borderRadius: 4,
              marginHorizontal: 12,
              overflow: 'hidden',
              transform: [{ translateY: -80 }],
            }}>
            {/* Header */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: colors.card || '#2a2b2e',
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderBottomWidth: 0.5,
                borderBottomColor: colors.border || '#333',
              }}>
              <Icon
                name="bookmark"
                size={18}
                color={colors.secondary || '#4dabf7'}
                style={{ marginRight: 10 }}
              />
              <Text
                style={{
                  flex: 1,
                  color: colors.text,
                  fontSize: fontSizes.h3,
                  fontWeight: 'bold',
                }}>
                {t('reminders.createList') || 'Vytvořit seznam'}
              </Text>
              <TouchableRipple
                onPress={() => this.setState({ isCreateDialogOpen: false })}
                style={{ padding: 4 }}>
                <Icon name="x" size={18} color={colors.disabled || '#888'} />
              </TouchableRipple>
            </View>

            <Dialog.Content style={{ paddingHorizontal: 2, paddingTop: 4, paddingBottom: 0 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: colors.row || colors.card || '#1a1b1d',
                  borderLeftWidth: 3,
                  borderLeftColor: colors.secondary || '#4dabf7',
                  paddingHorizontal: 10,
                  marginBottom: 2,
                }}>
                <Icon
                  name="edit-2"
                  size={16}
                  color={colors.secondary || '#4dabf7'}
                  style={{ marginRight: 8 }}
                />
                <TextInput
                  value={this.state.newListName}
                  onChangeText={text => this.setState({ newListName: text })}
                  autoFocus
                  placeholder={t('reminders.listNamePlaceholder') || 'Zadejte název seznamu...'}
                  placeholderTextColor={colors.disabled || '#666'}
                  selectionColor={colors.secondary || '#4dabf7'}
                  style={{
                    flex: 1,
                    height: 42,
                    color: colors.text,
                    fontSize: fontSizes.p,
                    paddingHorizontal: 4,
                  }}
                  onSubmitEditing={() => {
                    if (this.state.newListName?.trim()) {
                      this.onCreateList()
                    }
                  }}
                />
                {!!this.state.newListName && (
                  <TouchableRipple
                    onPress={() => this.setState({ newListName: '' })}
                    style={{ padding: 4 }}>
                    <Icon name="x" size={16} color={colors.disabled || '#666'} />
                  </TouchableRipple>
                )}
              </View>
            </Dialog.Content>

            <Dialog.Actions style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
              <Button
                onPress={() => this.setState({ isCreateDialogOpen: false })}
                color={colors.disabled || '#888'}>
                {t('cancel') || 'Zrušit'}
              </Button>
              <Button
                disabled={!this.state.newListName?.trim()}
                onPress={() => this.onCreateList()}
                color={colors.secondary || '#4dabf7'}>
                {t('reminders.createList') || 'Vytvořit'}
              </Button>
            </Dialog.Actions>
          </Dialog>
        </Portal>
      </View>
    )
  }
}

export function RemindersView({ navigation }: { navigation: any }) {
  const nyx = useSessionClient()
  const theme = useTheme()
  const dispatch = useAppDispatch()
  const isFocused = useIsFocused()
  const bookmarks = useAppSelector(state => selectFeed(state, 'bookmarks'))
  const mail = useAppSelector(state => selectFeed(state, 'reminderMail'))
  const customLists = useAppSelector(selectCustomLists)
  const progressMode = useAppSelector(state => resolveFetchProgressMode(selectSettings(state), 'lists'))
  const isBottomTabs = useAppSelector(state => selectSettings(state).isBottomTabs)
  useListFocus(navigation, () => {
    if (!nyx || !theme?.metrics) return
    void dispatch(loadReminders(nyx, theme.metrics.fontSizes.p, 'bookmarks'))
    void dispatch(loadReminders(nyx, theme.metrics.fontSizes.p, 'reminderMail'))
  })
  if (!nyx || !theme?.colors) return null
  return <RemindersContent {...{ navigation, dispatch, nyx, theme, isFocused, bookmarks, mail, customLists, progressMode, isBottomTabs }} />
}
