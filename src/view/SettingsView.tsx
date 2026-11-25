import React, { Component } from 'react'
import { ActivityIndicator, Dimensions, FlatList, Keyboard, LayoutAnimation, Modal, SafeAreaView, ScrollView, TextInput, TouchableOpacity, View } from 'react-native'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectSettings } from '../store/settings'
import { saveSettings, type SettingsUpdate } from '../store/settingsActions'
import { subscribeAccountFcm, unsubscribeAccountFcm } from '../store/fcmSettings'
import type { AppDispatch } from '../store/store'
import type { AppSettings } from '../settings/config'
import { getLlmCredentials } from '../settings/persistence'
import { Text, TouchableRipple } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import {
  androidStackBottomInset,
  ButtonComponent,
  confirm,
  DoubleTapDeleteButton,
  FilterSettingsDialog,
  FormRowSelectComponent,
  FormRowToggleComponent,
  LlmModelPickerDialog,
  LlmSystemPromptDialog,
} from '../component'
import { LlmLumoQuota } from '../component/llm/LlmLumoQuota'
import {
  fetchLlmModels,
  canonicalLumoModelId,
  canonicalLumoModelName,
  isProtonModel,
  LlmProviderId,
  LlmSavedModels,
  normalizeLlmProvider,
  normalizeOpenAiBaseUrl,
  openAiBaseUrlError,
  IMAGE_DOWNLOAD_LIMITS_KB,
  IMAGE_DOWNLOAD_OFF,
  MainContext,
  OpenRouterModel,
  Storage,
  t,
  Theme,
  Nyx,
  authenticateFingerprint,
  FINGERPRINT_LOCK_MINUTES,
  hasFingerprintSensor,
  FETCH_PROGRESS_ENTER_DEFAULT,
  FETCH_PROGRESS_LISTS_DEFAULT,
  FETCH_PROGRESS_MORE_DEFAULT,
  discussionCacheReport,
  emptyDiscussionCache,
  forgetCachedDiscussion,
  readDiscussionCache,
  readDiscussionListCache,
  readFeedCache,
  updateDiscussionCache,
  updateDiscussionListCache,
  updateFeedCache,
  emptyFeedCache,
  forgetFeed,
  withFeedCacheReport,
  FeedCacheKind,
  normalizeDiscussionCacheLimit,
  normalizeFetchProgressMode,
  normalizeFingerprintLockMinutes,
  normalizeImageDownloadMaxKb,
  normalizeImageFileTimeoutMs,
  normalizeImageSizeTimeoutMs,
  IMAGE_BYTE_FETCH_TIMEOUT_MS,
  IMAGE_SIZE_TIMEOUT_MS,
  normalizeTimelineVisibleDays,
  uploadSizeLabel,
  timelineVisibleDayOptions,
  useTheme,
} from '../lib'

const SettingsSection = ({
  title,
  open,
  onToggle,
  children,
}: {
  title: string
  open: boolean
  onToggle: () => void
  children: React.ReactNode
}) => {
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = useTheme()
  return (
    <View style={{ marginBottom: blocks.medium }}>
      <TouchableRipple
        rippleColor={colors.ripple}
        onPress={onToggle}
        style={{
          backgroundColor: colors.tertiary,
          borderRadius: 0,
          marginBottom: open ? blocks.small : 0,
          minHeight: blocks.rowDiscussion,
          justifyContent: 'center',
          paddingHorizontal: blocks.medium,
        }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: blocks.rowDiscussion }}>
          <Text numberOfLines={1} style={{ flex: 1, color: colors.text, fontSize: fontSizes.p, fontWeight: '700' }}>
            {title}
          </Text>
          {!open && <Icon name="plus" size={fontSizes.p} color={colors.text} />}
        </View>
      </TouchableRipple>
      {open ? children : null}
    </View>
  )
}

const SettingsSelectRow = ({
  label,
  value,
  options,
  onSelect,
  rowHeight,
}: {
  label: string
  value?: string
  options: Array<{ value: string; label?: string; disabled?: boolean }>
  onSelect: Function
  rowHeight: number
}) => {
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = useTheme()
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 0,
        marginBottom: blocks.small,
        height: rowHeight,
        paddingHorizontal: blocks.medium,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
      <Text
        numberOfLines={2}
        style={{ flex: 1, color: colors.text, fontSize: fontSizes.p, paddingRight: blocks.medium }}>
        {label}
      </Text>
      <FormRowSelectComponent value={value} options={options} onSelect={onSelect} />
    </View>
  )
}

type Props = {
  config: AppSettings
  dispatch: AppDispatch
  navigation?: any
}
type State = {
  isFetching: boolean
  hasFingerprint: boolean
  imageFileTimeoutMs: number | string
  imageSizeTimeoutMs: number | string
  discussionCacheLimit: number | string
  discussionCacheReport: {
    bytes: number
    clubs: Array<{ id: string; name: string; posts: number; from: string; to: string }>
    historyCount: number
    bookmarkCount: number
    remindersCount?: number
    mailCount?: number
    eventsCount?: number
    notificationsCount?: number
  } | null
  isDiscussionCacheClubsVisible: boolean
  confirmingCacheClubId?: string | null
  openRouterApiKey: string
  openaiApiKey: string
  openaiBaseUrl: string
  isFetchingModels: boolean
  keyboardPad: number
  models: OpenRouterModel[]
  isModelPickerVisible: boolean
  isSystemPromptDialogVisible: boolean
  llmError: string | null
  theme: Theme
  username: string
  isVisible: boolean
}
class SettingsScreen extends Component<Props> {
  static contextType = MainContext
  nyx?: Nyx
  unsubscribeFocus?: () => void
  cacheClubTimer?: ReturnType<typeof setTimeout>
  llmListProvider: LlmProviderId = 'openrouter'
  llmIgnoreStoredModel = false
  settingsScroll: ScrollView | null = null
  settingsScrollY = 0
  settingsContentHeight = 0
  endpointField: View | null = null
  apiKeyField: View | null = null
  focusedField: View | null = null
  keyboardFrame?: { screenY?: number; height?: number }
  keyboardShowSub?: { remove: () => void }
  keyboardHideSub?: { remove: () => void }
  state: Readonly<Partial<State>> = {
    isFetching: false,
    hasFingerprint: false,
    discussionCacheReport: null,
    isDiscussionCacheClubsVisible: false,
    confirmingCacheClubId: null,
    ...getLlmCredentials(),
    isFetchingModels: false,
    keyboardPad: 0,
    models: [],
    isModelPickerVisible: false,
    isSystemPromptDialogVisible: false,
    llmError: null,
    username: '',
    isVisible: true,
  }

  componentDidMount() {
    this.nyx = this.context.nyx
    this.setTheme()
    this.loadCachedModels()
    this.keyboardShowSub = Keyboard.addListener('keyboardDidShow', e => {
      this.keyboardFrame = e?.endCoordinates
      setTimeout(() => this.scrollFocusedFieldIntoView(), 60)
    })
    this.keyboardHideSub = Keyboard.addListener('keyboardDidHide', () => {
      this.keyboardFrame = undefined
      this.focusedField = null
      if (this.state.keyboardPad) {
        this.setState({ keyboardPad: 0 })
      }
    })
    hasFingerprintSensor().then(hasFingerprint => this.setState({ hasFingerprint }))
    this.loadDiscussionCacheReport()
    this.unsubscribeFocus = this.props.navigation?.addListener('focus', () => {
      this.loadDiscussionCacheReport()
      this.loadCachedModels()
    })
  }

  llmProvider(): LlmProviderId {
    return normalizeLlmProvider(this.props.config.llmProvider)
  }

  async loadCachedModels() {
    const provider = this.llmProvider()
    this.llmListProvider = provider
    try {
      const cached = await Storage.getCachedLlmModels(provider)
      const hasLumo = provider === 'lumo' ? (cached || []).some(m => isProtonModel(m.id)) : true
      if (
        this.llmListProvider === provider &&
        Array.isArray(cached) &&
        cached.length > 0 &&
        hasLumo &&
        (this.state.models || []).length === 0
      ) {
        this.setState({ models: cached })
      } else if (provider === 'lumo' && (!cached || cached.length === 0 || !hasLumo)) {
        void this.fetchModels({ keepSelection: true })
      }
    } catch (e) {
      console.warn('Failed to load cached LLM models', e)
    }
  }

  componentWillUnmount() {
    this.unsubscribeFocus?.()
    this.keyboardShowSub?.remove()
    this.keyboardHideSub?.remove()
    if (this.cacheClubTimer) {
      clearTimeout(this.cacheClubTimer)
    }
  }

  focusLlmField(field: View | null) {
    this.focusedField = field
    setTimeout(() => this.scrollFocusedFieldIntoView(), 60)
  }

  // The LLM endpoint and key sit at the bottom of settings. Scroll that row
  // above the keyboard, and add only the padding the scroll range still lacks.
  scrollFocusedFieldIntoView() {
    const field = this.focusedField
    const scroll = this.settingsScroll
    if (!field?.measureInWindow || !scroll?.measureInWindow) {
      return
    }
    field.measureInWindow((_x, y, _w, h) => {
      if (!h) {
        return
      }
      scroll.measureInWindow((_sx, sy, _sw, sh) => {
        const frame = this.keyboardFrame
        const windowHeight = Dimensions.get('window').height
        const screenHeight = Dimensions.get('screen').height
        const shrunkBy = Math.max(0, screenHeight - windowHeight)
        let visibleBottom = sy + sh - 12
        if (typeof frame?.screenY === 'number' && frame.screenY > 0 && frame.screenY < visibleBottom) {
          visibleBottom = frame.screenY - 12
        } else if ((frame?.height || 0) > 80 && shrunkBy < 80) {
          visibleBottom -= Math.min(frame?.height || 0, sh * 0.55)
        }
        const delta = y + h - visibleBottom
        if (delta <= 8) {
          return
        }
        const maxScroll = Math.max(0, this.settingsContentHeight - sh)
        const room = maxScroll - this.settingsScrollY
        if (room + 8 >= delta) {
          scroll.scrollTo({ y: this.settingsScrollY + delta, animated: true })
          return
        }
        const missing = Math.ceil(delta - Math.max(0, room) + 24)
        if ((this.state.keyboardPad || 0) >= missing) {
          scroll.scrollTo({ y: this.settingsScrollY + delta, animated: true })
          return
        }
        this.setState({ keyboardPad: missing }, () => {
          setTimeout(() => {
            this.settingsScroll?.scrollTo({ y: this.settingsScrollY + delta + 24, animated: true })
          }, 50)
        })
      })
    })
  }

  async cacheReport() {
    const [clubs, lists, feeds] = await Promise.all([readDiscussionCache(), readDiscussionListCache(), readFeedCache()])
    return withFeedCacheReport(
      discussionCacheReport({ ...clubs, history: lists.history, bookmarks: lists.bookmarks }),
      feeds,
    )
  }

  async writeDiscussionCache(mutate) {
    const [next, lists, feeds] = await Promise.all([
      updateDiscussionCache(mutate),
      readDiscussionListCache(),
      readFeedCache(),
    ])
    this.setState({
      discussionCacheReport: withFeedCacheReport(
        discussionCacheReport({ ...next, history: lists.history, bookmarks: lists.bookmarks }),
        feeds,
      ),
      confirmingCacheClubId: null,
    })
  }

  async deleteCachedClub(id: string) {
    await this.writeDiscussionCache(store => forgetCachedDiscussion(store, id))
  }

  async deleteFeedCache(kind: FeedCacheKind) {
    await updateFeedCache(store => forgetFeed(store, kind))
    const discussionCacheReport = await this.cacheReport()
    this.setState({ discussionCacheReport })
  }

  async deleteDiscussionCache() {
    await updateDiscussionListCache(() => ({ history: null, bookmarks: null }))
    await updateFeedCache(() => emptyFeedCache())
    await this.writeDiscussionCache(() => emptyDiscussionCache())
    this.setState({ isDiscussionCacheClubsVisible: false })
  }

  onCachedClubPress(id: string) {
    if (this.cacheClubTimer) {
      clearTimeout(this.cacheClubTimer)
    }
    if (this.state.confirmingCacheClubId === id) {
      this.deleteCachedClub(id)
      return
    }
    this.setState({ confirmingCacheClubId: id })
    this.cacheClubTimer = setTimeout(() => {
      if (this.state.confirmingCacheClubId === id) {
        this.setState({ confirmingCacheClubId: null })
      }
    }, 3500)
  }

  async loadDiscussionCacheReport() {
    try {
      this.setState({ discussionCacheReport: await this.cacheReport() })
    } catch (e) {
      console.warn(e)
      this.setState({
        discussionCacheReport: withFeedCacheReport(
          discussionCacheReport({ discussions: [], history: null, bookmarks: null }),
          null,
        ),
      })
    }
  }

  renderFeedCacheRow(label: string, count: number | undefined, kind: FeedCacheKind) {
    if (!count) {
      return null
    }
    const liveTheme = (this.context as any)?.theme
    const theme = liveTheme?.colors ? liveTheme : this.state.theme
    if (!theme?.colors) {
      return null
    }
    const rowHeight = Math.max(48, Math.round(theme.metrics.blocks.rowDiscussion + theme.metrics.blocks.large))
    return (
      <View
        key={kind}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: theme.colors.surface,
          borderRadius: 0,
          marginBottom: theme.metrics.blocks.small,
          minHeight: rowHeight,
          paddingHorizontal: theme.metrics.blocks.medium,
        }}>
        <Text style={{ flex: 1, color: theme.colors.text, fontSize: theme.metrics.fontSizes.p }}>{label}</Text>
        <Text style={{ color: theme.colors.faded, fontSize: theme.metrics.fontSizes.small, marginRight: 8 }}>{count}</Text>
        <DoubleTapDeleteButton
          iconSize={theme.metrics.fontSizes.p}
          onDelete={() => this.deleteFeedCache(kind)}
          style={{ borderRadius: 0, alignSelf: 'center' }}
        />
      </View>
    )
  }

  discussionCacheContentLabel(report: { clubs: any[]; historyCount: number; bookmarkCount: number }) {
    const clubs = this.czechCount(
      report.clubs.length,
      t('profile.discussionCacheClubOne'),
      `${t('profile.discussionCacheClubFew')}`.replace('%s', String(report.clubs.length)),
      `${t('profile.discussionCacheClubMany')}`.replace('%s', String(report.clubs.length)),
    )
    return `${clubs}, ${t('history')} ${report.historyCount}, ${t('bookmarks')} ${report.bookmarkCount}`
  }

  czechCount(count: number, one: string, few: string, many: string) {
    const n = Math.abs(count)
    if (n === 1) {
      return one
    }
    if (n >= 2 && n <= 4) {
      return few
    }
    return many
  }

  setTheme() {
    this.setState({ theme: this.context.theme })
  }

  llmProviderLabel(provider: LlmProviderId = this.llmProvider()): string {
    if (provider === 'lumo') {
      return t('profile.llm.providerLumo') || 'Proton Lumo'
    }
    if (provider === 'openai') {
      return t('profile.llm.providerOpenai') || 'OpenAI'
    }
    return t('profile.llm.providerOpenRouter') || 'OpenRouter'
  }

  async fetchModels(options?: { keepSelection?: boolean; provider?: LlmProviderId }): Promise<OpenRouterModel[] | null> {
    const provider = options?.provider || this.llmProvider()
    this.llmListProvider = provider
    const apiKey = provider === 'openai' ? this.state.openaiApiKey || '' : this.state.openRouterApiKey || ''
    const baseUrl = (this.state.openaiBaseUrl ?? this.props.config.openaiBaseUrl) || ''
    if (provider === 'openai') {
      const endpointError = openAiBaseUrlError(baseUrl)
      if (endpointError) {
        this.setState({ llmError: endpointError })
        return null
      }
    }
    if (provider !== 'lumo' && !apiKey.trim()) {
      this.setState({
        llmError:
          provider === 'openai'
            ? t('profile.llm.apiKeyRequiredOpenai') || 'Nejprve zadejte API klíč.'
            : t('profile.llm.apiKeyRequired') || 'Nejprve zadejte OpenRouter API klíč.',
      })
      return null
    }
    this.setState({ isFetchingModels: true, llmError: null })
    try {
      const models = await fetchLlmModels({ provider, apiKey, baseUrl })
      if (this.llmListProvider !== provider) {
        return null
      }
      if (models.length === 0) {
        this.setState({
          models: [],
          isFetchingModels: false,
          llmError: t('profile.llm.noModels') || 'Server nevrátil žádné modely.',
        })
        return null
      }
      const ignoreStored = this.llmIgnoreStoredModel
      this.llmIgnoreStoredModel = false
      this.setState({ models, isFetchingModels: false })
      await Storage.setCachedLlmModels(models, provider)
      if (
        !options?.keepSelection &&
        this.llmListProvider === provider &&
        (ignoreStored || !this.props.config.selectedLlmModel)
      ) {
        await this.onSelectModel(models[0], provider)
      }
      return models
    } catch (e: any) {
      if (this.llmListProvider !== provider) {
        return null
      }
      this.setState({
        isFetchingModels: false,
        llmError: e?.message || t('profile.llm.errorFetchingModels') || 'Chyba při stahování modelů.',
      })
      return null
    }
  }

  async onSelectModel(model: OpenRouterModel, provider = this.llmProvider()) {
    const selected = { id: model.id, name: model.name || model.id }
    const saved = await this.setOptions(current => ({
      llmModels: { ...current.llmModels, [provider]: selected },
      ...(current.llmProvider === provider && {
        selectedLlmModel: selected.id,
        selectedLlmModelName: selected.name,
      }),
    }))
    if (saved) this.setState({ isModelPickerVisible: false })
  }

  async persistOpenAiCredentials() {
    const openaiBaseUrl = this.state.openaiBaseUrl ?? this.props.config.openaiBaseUrl ?? ''
    const openaiApiKey = this.state.openaiApiKey || ''
    const urlChanged = normalizeOpenAiBaseUrl(openaiBaseUrl) !== normalizeOpenAiBaseUrl(this.props.config.openaiBaseUrl || '')
    if (urlChanged) {
      await Storage.setCachedLlmModels([], 'openai')
    }
    const saved = await this.setOptions(current => {
      const patch = { openaiBaseUrl, openaiApiKey }
      if (!urlChanged) return patch
      const llmModels = { ...current.llmModels }
      delete llmModels.openai
      return {
        ...patch,
        llmModels,
        ...(current.llmProvider === 'openai' && { selectedLlmModel: '', selectedLlmModelName: '' }),
      }
    })
    if (saved && urlChanged && this.llmProvider() === 'openai') {
      this.llmIgnoreStoredModel = true
      this.llmListProvider = 'openai'
      this.setState({ models: [], llmError: null, isModelPickerVisible: false })
    }
  }

  async onChangeLlmProvider(nextValue: string) {
    const next = normalizeLlmProvider(nextValue)
    const current = this.llmProvider()
    if (next === current) {
      return
    }
    this.llmListProvider = next
    this.llmIgnoreStoredModel = false
    const saved = await this.setOptions(config => {
      const previous = normalizeLlmProvider(config.llmProvider)
      const llmModels: LlmSavedModels = { ...config.llmModels }
      if (config.selectedLlmModel) {
        llmModels[previous] = {
          id: config.selectedLlmModel,
          name: config.selectedLlmModelName || config.selectedLlmModel,
        }
      }
      if (next === 'lumo') {
        const id = canonicalLumoModelId(llmModels.lumo?.id || config.selectedLlmModel)
        llmModels.lumo = { id, name: canonicalLumoModelName(id) }
      }
      return {
        llmProvider: next,
        llmProviderChosen: true,
        llmModels,
        selectedLlmModel: llmModels[next]?.id || '',
        selectedLlmModelName: llmModels[next]?.name || '',
      }
    })
    if (!saved || this.llmListProvider !== next) return
    this.setState({ models: [], llmError: null, isModelPickerVisible: false })
    try {
      const cached = await Storage.getCachedLlmModels(next)
      const hasLumo = next === 'lumo' ? (cached || []).some(m => isProtonModel(m.id)) : true
      if (this.llmListProvider === next && Array.isArray(cached) && hasLumo && cached.length > 0) {
        this.setState({ models: cached })
      } else if (next === 'lumo') {
        void this.fetchModels({ keepSelection: true, provider: next })
      }
    } catch (e) {
      console.warn('Failed to load cached LLM models', e)
    }
  }

  settingsSectionOpen(id: string) {
    return this.props.config.settingsSectionsOpen?.[id] !== false
  }

  toggleSettingsSection(id: string) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)
    void this.setOptions(({ settingsSectionsOpen }) => ({
      settingsSectionsOpen: { ...settingsSectionsOpen, [id]: settingsSectionsOpen[id] === false },
    }))
  }

  setOptions(update: SettingsUpdate) {
    return this.props.dispatch(saveSettings(update))
  }

  async setOption(name, val) {
    await this.setOptions(config => {
      const isBookmarksCollision =
        name === 'isBookmarksEnabled' && !val && config.initialRouteName === 'bookmarksStack'
      const isHistoryCollision =
        name === 'isHistoryEnabled' && !val && config.initialRouteName === 'historyStack'
      if (isBookmarksCollision) {
        return { [name]: val, initialRouteName: config.isHistoryEnabled ? 'historyStack' : 'mailStack' }
      }
      if (isHistoryCollision) {
        return { [name]: val, initialRouteName: config.isBookmarksEnabled ? 'bookmarksStack' : 'mailStack' }
      }
      return { [name]: val }
    })
    if (name === 'imageFileTimeoutMs' || name === 'imageSizeTimeoutMs' || name === 'discussionCacheLimit') {
      this.setState({ [name]: undefined })
    }
  }

  languageLabel(lang?: string) {
    switch (lang) {
      case 'cs':
        return t('profile.languageCs') || 'Čeština'
      case 'en':
        return t('profile.languageEn') || 'English'
      case 'auto':
      default:
        return t('profile.languageAuto') || 'Auto (podle systému)'
    }
  }

  languageOptions() {
    return [
      { value: 'auto', label: t('profile.languageAuto') || 'Auto (podle systému)' },
      { value: 'cs', label: t('profile.languageCs') || 'Čeština' },
      { value: 'en', label: t('profile.languageEn') || 'English' },
    ]
  }

  async onSelectLanguage(lang: string) {
    await this.setOption('language', lang)
  }

  fingerprintAfterLabel(minutes?: number) {
    const value = normalizeFingerprintLockMinutes(minutes)
    if (value <= 0) {
      return t('profile.fingerprintImmediately')
    }
    return `${value} min`
  }

  async onFingerprintLock(enabled: boolean) {
    if (!enabled) {
      await this.setOption('isFingerprintLockEnabled', false)
      return
    }
    const ok = await authenticateFingerprint(t('profile.fingerprintPrompt'), t('cancel'))
    if (!ok) {
      return
    }
    await this.setOption('isFingerprintLockEnabled', true)
  }

  imageDownloadLabel(maxKb?: number | null) {
    if (maxKb === IMAGE_DOWNLOAD_OFF) {
      return t('profile.imageDownloadOff')
    }
    if (maxKb == null) {
      return t('profile.imageDownloadUnlimited')
    }
    const size = maxKb >= 1024 ? '1 MB' : `${maxKb} kB`
    return `${t('profile.imageDownloadMax')}`.replace('%s', size)
  }

  fetchProgressLabel(mode?: string) {
    if (mode === 'off') {
      return t('profile.fetchProgressOff')
    }
    if (mode === 'overall') {
      return t('profile.fetchProgressOverall')
    }
    return t('profile.fetchProgressDetailed')
  }

  fetchProgressOptions() {
    return [
      { value: 'off', label: t('profile.fetchProgressOff') },
      { value: 'overall', label: t('profile.fetchProgressOverall') },
      { value: 'detailed', label: t('profile.fetchProgressDetailed') },
    ]
  }

  fetchProgressGlobalOptions() {
    return [
      { value: 'detailed', label: t('profile.fetchProgressDetailed') },
      { value: 'off', label: t('profile.fetchProgressNone') },
    ]
  }

  async setFetchProgress(mode: string) {
    const next = mode === 'off' ? 'off' : 'detailed'
    await this.setOptions({ fetchProgress: next, isFetchProgressEnabled: next !== 'off' })
  }

  imageDownloadOptions() {
    return [
      { value: 'off', label: t('profile.imageDownloadOff') },
      ...IMAGE_DOWNLOAD_LIMITS_KB.map(kb => ({
        value: `${kb}`,
        label: this.imageDownloadLabel(kb),
      })),
      { value: 'unlimited', label: t('profile.imageDownloadUnlimited') },
    ]
  }

  async subscribeFCM() {
    const isConfirmed = await confirm(t('confirm'), t('profile.fcm.subscribe.message'))
    if (!isConfirmed) {
      return
    }
    this.setState({ isFetching: true })
    if (this.nyx) await this.props.dispatch(subscribeAccountFcm(this.nyx, true))
    this.setState({ isFetching: false })
  }

  async unsubscribeFCM() {
    const isConfirmed = await confirm(t('confirm'), t('profile.fcm.unsubscribe.message'))
    if (!isConfirmed) {
      return
    }
    this.setState({ isFetching: true })
    if (this.nyx) await this.props.dispatch(unsubscribeAccountFcm(this.nyx))
    this.setState({ isFetching: false })
  }

  async logout() {
    const isConfirmed = await confirm(t('confirm'), `${t('profile.logout')}?`)
    if (!isConfirmed) {
      return
    }
    this.setState({ isFetching: true })
    // await this.unsubscribeFCM()
    this.nyx && this.nyx.logout()
    this.setState({ isFetching: false })
  }

  render() {
    const liveTheme = (this.context as any)?.theme
    const theme = liveTheme?.colors ? liveTheme : this.state.theme
    if (!theme?.colors) {
      return null
    }
    const rowHeight = Math.max(48, Math.round(theme.metrics.blocks.rowDiscussion + theme.metrics.blocks.large))
    return (
      <View style={{ backgroundColor: theme.colors.background, height: '100%' }}>
        <ScrollView
          ref={ref => {
            this.settingsScroll = ref
          }}
          style={{ backgroundColor: theme.colors.background }}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={e => {
            this.settingsScrollY = e.nativeEvent.contentOffset.y
          }}
          onContentSizeChange={(_w, h) => {
            this.settingsContentHeight = h
          }}
          contentContainerStyle={{
            paddingBottom: 150 + androidStackBottomInset + (this.state.keyboardPad || 0),
          }}>
          <SettingsSection
            title={t('profile.general')}
            open={this.settingsSectionOpen('general')}
            onToggle={() => this.toggleSettingsSection('general')}>
            <ButtonComponent
              label={t('profile.logout')}
              icon={'lock'}
              textAlign={'left'}
              color={theme.colors.accent}
              backgroundColor={theme.colors.surface}
              borderRadius={0}
              fontSize={theme.metrics.fontSizes.p}
              lineHeight={rowHeight}
              marginBottom={theme.metrics.blocks.small}
              onPress={() => this.logout()}
            />
            <SettingsSelectRow
              rowHeight={rowHeight}
              label={t('profile.language')}
              value={this.languageLabel(this.props.config.language)}
              onSelect={val => this.onSelectLanguage(val)}
              options={this.languageOptions()}
            />
          </SettingsSection>
          <SettingsSection
            title={t('profile.security')}
            open={this.settingsSectionOpen('security')}
            onToggle={() => this.toggleSettingsSection('security')}>
            {(this.state.hasFingerprint || this.props.config.isFingerprintLockEnabled) && (
              <FormRowToggleComponent
                card
              rowHeight={rowHeight}
                label={t('profile.fingerprintLock')}
                value={!!this.props.config.isFingerprintLockEnabled}
                onChange={val => this.onFingerprintLock(val)}
              />
            )}
            {!!this.props.config.isFingerprintLockEnabled && (
              <SettingsSelectRow
                rowHeight={rowHeight}
                label={t('profile.fingerprintAfter')}
                value={this.fingerprintAfterLabel(this.props.config.fingerprintLockMinutes)}
                onSelect={val => this.setOption('fingerprintLockMinutes', normalizeFingerprintLockMinutes(val))}
                options={FINGERPRINT_LOCK_MINUTES.map(minutes => ({
                  value: `${minutes}`,
                  label: this.fingerprintAfterLabel(minutes),
                }))}
              />
            )}
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('profile.appCover')}
              value={!!this.props.config.isAppCoverEnabled}
              onChange={val => this.setOption('isAppCoverEnabled', val)}
            />
          </SettingsSection>
          <SettingsSection
            title={t('profile.navigation')}
            open={this.settingsSectionOpen('navigation')}
            onToggle={() => this.toggleSettingsSection('navigation')}>
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('profile.tabsOnBottom')}
              value={!!this.props.config.isBottomTabs}
              onChange={val => this.setOption('isBottomTabs', val)}
            />
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('profile.navbarExpand')}
              value={!!this.props.config.isNavbarExpandEnabled}
              onChange={val => this.setOption('isNavbarExpandEnabled', val)}
            />
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('profile.navGestures')}
              value={!!this.props.config.isNavGesturesEnabled}
              onChange={val => this.setOption('isNavGesturesEnabled', val)}
            />
          </SettingsSection>
          <SettingsSection
            title={t('profile.reading')}
            open={this.settingsSectionOpen('reading')}
            onToggle={() => this.toggleSettingsSection('reading')}>
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('profile.isUnreadToggleEnabled')}
              value={!!this.props.config.isUnreadToggleEnabled}
              onChange={val => this.setOption('isUnreadToggleEnabled', val)}
            />
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('profile.bookmarkSectionReadFilter')}
              value={this.props.config.isBookmarkSectionReadFilterEnabled !== false}
              onChange={val => this.setOption('isBookmarkSectionReadFilterEnabled', val)}
            />
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('profile.isSwipeablePostHeader')}
              value={!!this.props.config.isSwipeablePostHeader}
              onChange={val => this.setOption('isSwipeablePostHeader', val)}
            />
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('profile.isLocalLastReadEnabled')}
              value={this.props.config.isLocalLastReadEnabled !== false}
              onChange={val => this.setOption('isLocalLastReadEnabled', val)}
            />
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('profile.isTextSelectionEnabled')}
              value={this.props.config.isTextSelectionEnabled !== false}
              onChange={val => this.setOption('isTextSelectionEnabled', val)}
            />
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('profile.isPostMarkdownEnabled')}
              value={this.props.config.isPostMarkdownEnabled !== false}
              onChange={val => this.setOption('isPostMarkdownEnabled', val)}
            />
          </SettingsSection>
          <SettingsSection
            title={t('profile.media')}
            open={this.settingsSectionOpen('media')}
            onToggle={() => this.toggleSettingsSection('media')}>
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('profile.uploadVideoTag')}
              value={this.props.config.isUploadVideoTagEnabled !== false}
              onChange={val => this.setOption('isUploadVideoTagEnabled', val)}
            />
            <SettingsSelectRow
              rowHeight={rowHeight}
              label={t('profile.imageDownload')}
              value={this.imageDownloadLabel(this.props.config.imageDownloadMaxKb)}
              onSelect={val => this.setOption('imageDownloadMaxKb', normalizeImageDownloadMaxKb(val))}
              options={this.imageDownloadOptions()}
            />
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                height: rowHeight,
                overflow: 'hidden',
                backgroundColor: theme.colors.surface,
                borderRadius: 0,
                marginBottom: theme.metrics.blocks.small,
                paddingHorizontal: theme.metrics.blocks.medium,
              }}>
              <Text style={{ flex: 1, color: theme.colors.text, fontSize: theme.metrics.fontSizes.p }}>
                {t('profile.imageFileTimeout')}
              </Text>
              <TextInput
                value={String((this.state.imageFileTimeoutMs ?? this.props.config.imageFileTimeoutMs) ?? IMAGE_BYTE_FETCH_TIMEOUT_MS)}
                keyboardType="number-pad"
                onChangeText={val => this.setState({ imageFileTimeoutMs: val.replace(/[^0-9]/g, '') })}
                onBlur={() =>
                  this.setOption(
                    'imageFileTimeoutMs',
                    normalizeImageFileTimeoutMs((this.state.imageFileTimeoutMs ?? this.props.config.imageFileTimeoutMs)),
                  )
                }
                style={{
                  width: 90,
                  color: theme.colors.text,
                  fontSize: theme.metrics.fontSizes.p,
                  textAlign: 'right',
                  paddingVertical: 8,
                }}
              />
            </View>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                height: rowHeight,
                overflow: 'hidden',
                backgroundColor: theme.colors.surface,
                borderRadius: 0,
                marginBottom: theme.metrics.blocks.small,
                paddingHorizontal: theme.metrics.blocks.medium,
              }}>
              <Text style={{ flex: 1, color: theme.colors.text, fontSize: theme.metrics.fontSizes.p }}>
                {t('profile.imageDimensionsTimeout')}
              </Text>
              <TextInput
                value={String((this.state.imageSizeTimeoutMs ?? this.props.config.imageSizeTimeoutMs) ?? IMAGE_SIZE_TIMEOUT_MS)}
                keyboardType="number-pad"
                onChangeText={val => this.setState({ imageSizeTimeoutMs: val.replace(/[^0-9]/g, '') })}
                onBlur={() =>
                  this.setOption(
                    'imageSizeTimeoutMs',
                    normalizeImageSizeTimeoutMs((this.state.imageSizeTimeoutMs ?? this.props.config.imageSizeTimeoutMs)),
                  )
                }
                style={{
                  width: 90,
                  color: theme.colors.text,
                  fontSize: theme.metrics.fontSizes.p,
                  textAlign: 'right',
                  paddingVertical: 8,
                }}
              />
            </View>
            <SettingsSelectRow
              rowHeight={rowHeight}
              label={t('profile.fetchProgress')}
              value={
                this.props.config.fetchProgress === 'off'
                  ? t('profile.fetchProgressNone')
                  : t('profile.fetchProgressDetailed')
              }
              onSelect={val => this.setFetchProgress(val)}
              options={this.fetchProgressGlobalOptions()}
            />
            {this.props.config.fetchProgress !== 'off' && (
              <View>
                <SettingsSelectRow
                  rowHeight={rowHeight}
                  label={t('profile.fetchProgressEnter')}
                  value={this.fetchProgressLabel(this.props.config.fetchProgressEnter)}
                  onSelect={val =>
                    this.setOption('fetchProgressEnter', normalizeFetchProgressMode(val, FETCH_PROGRESS_ENTER_DEFAULT))
                  }
                  options={this.fetchProgressOptions()}
                />
                <SettingsSelectRow
                  rowHeight={rowHeight}
                  label={t('profile.fetchProgressMore')}
                  value={this.fetchProgressLabel(this.props.config.fetchProgressMore)}
                  onSelect={val =>
                    this.setOption('fetchProgressMore', normalizeFetchProgressMode(val, FETCH_PROGRESS_MORE_DEFAULT))
                  }
                  options={this.fetchProgressOptions()}
                />
                <SettingsSelectRow
                  rowHeight={rowHeight}
                  label={t('profile.fetchProgressLists')}
                  value={this.fetchProgressLabel(this.props.config.fetchProgressLists)}
                  onSelect={val =>
                    this.setOption('fetchProgressLists', normalizeFetchProgressMode(val, FETCH_PROGRESS_LISTS_DEFAULT))
                  }
                  options={this.fetchProgressOptions()}
                />
              </View>
            )}
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('profile.discussionCache')}
              value={this.props.config.isDiscussionCacheEnabled !== false}
              onChange={val => this.setOption('isDiscussionCacheEnabled', val)}
            />
            {this.props.config.isDiscussionCacheEnabled !== false && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  height: rowHeight,
                  overflow: 'hidden',
                  backgroundColor: theme.colors.surface,
                  borderRadius: 0,
                  marginBottom: theme.metrics.blocks.small,
                  paddingHorizontal: theme.metrics.blocks.medium,
                }}>
                <Text style={{ flex: 1, color: theme.colors.text, fontSize: theme.metrics.fontSizes.p }}>
                  {t('profile.discussionCacheLimit')}
                </Text>
                <TextInput
                  value={String((this.state.discussionCacheLimit ?? this.props.config.discussionCacheLimit) ?? 30)}
                  keyboardType="number-pad"
                  onChangeText={val => this.setState({ discussionCacheLimit: val.replace(/[^0-9]/g, '') })}
                  onBlur={() =>
                    this.setOption(
                      'discussionCacheLimit',
                      normalizeDiscussionCacheLimit((this.state.discussionCacheLimit ?? this.props.config.discussionCacheLimit)),
                    )
                  }
                  style={{
                    width: 72,
                    color: theme.colors.text,
                    fontSize: theme.metrics.fontSizes.p,
                    textAlign: 'right',
                    paddingVertical: 8,
                  }}
                />
              </View>
            )}
            {this.props.config.isDiscussionCacheEnabled !== false && this.state.discussionCacheReport && (
              <View>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: theme.colors.surface,
                    borderRadius: 0,
                    marginBottom: theme.metrics.blocks.small,
                    paddingHorizontal: theme.metrics.blocks.medium,
                    paddingVertical: theme.metrics.blocks.small,
                  }}>
                  <View style={{ flex: 1, paddingRight: theme.metrics.blocks.medium }}>
                    <Text style={{ color: theme.colors.text, fontSize: theme.metrics.fontSizes.p }}>
                      {`${t('profile.discussionCacheSize')} ${uploadSizeLabel(this.state.discussionCacheReport.bytes)}`}
                    </Text>
                    <Text style={{ color: theme.colors.faded, fontSize: theme.metrics.fontSizes.small, marginTop: 4 }}>
                      {this.discussionCacheContentLabel(this.state.discussionCacheReport)}
                    </Text>
                  </View>
                  <DoubleTapDeleteButton
                    iconSize={theme.metrics.fontSizes.p}
                    onDelete={() => this.deleteDiscussionCache()}
                    style={{ borderRadius: 0, alignSelf: 'center' }}
                  />
                </View>
                {this.renderFeedCacheRow(t('events.title'), this.state.discussionCacheReport.eventsCount, 'events')}
                {this.renderFeedCacheRow(t('reminders.title'), this.state.discussionCacheReport.remindersCount, 'reminders')}
                {this.renderFeedCacheRow(t('mail'), this.state.discussionCacheReport.mailCount, 'mail')}
                {this.renderFeedCacheRow(
                  t('notifications'),
                  this.state.discussionCacheReport.notificationsCount,
                  'notifications',
                )}
                <TouchableRipple
                  rippleColor={theme.colors.ripple}
                  onPress={() => this.setState({ isDiscussionCacheClubsVisible: true })}
                  style={{
                    backgroundColor: theme.colors.surface,
                    borderRadius: 0,
                    marginBottom: theme.metrics.blocks.small,
                    minHeight: rowHeight,
                    paddingHorizontal: theme.metrics.blocks.medium,
                    justifyContent: 'center',
                  }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: rowHeight }}>
                    <Text style={{ flex: 1, color: theme.colors.text, fontSize: theme.metrics.fontSizes.p }}>
                      {t('profile.discussionCacheClubs')}
                    </Text>
                    <Icon name="chevron-right" size={theme.metrics.fontSizes.p} color={theme.colors.faded} />
                  </View>
                </TouchableRipple>
              </View>
            )}
          </SettingsSection>
          <SettingsSection
            title={t('events.title')}
            open={this.settingsSectionOpen('events')}
            onToggle={() => this.toggleSettingsSection('events')}>
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('events.friendBadges')}
              value={this.props.config.isEventFriendBadgesEnabled !== false}
              onChange={val => this.setOption('isEventFriendBadgesEnabled', val)}
            />
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('events.selfIcon')}
              value={this.props.config.isEventSelfIconEnabled !== false}
              onChange={val => this.setOption('isEventSelfIconEnabled', val)}
            />
            <SettingsSelectRow
              rowHeight={rowHeight}
              label={t('events.timelineDays')}
              value={`${normalizeTimelineVisibleDays(this.props.config.eventTimelineVisibleDays)}`}
              onSelect={val => this.setOption('eventTimelineVisibleDays', normalizeTimelineVisibleDays(val))}
              options={timelineVisibleDayOptions()}
            />
          </SettingsSection>
          <SettingsSection
            title={t('profile.sections')}
            open={this.settingsSectionOpen('sections')}
            onToggle={() => this.toggleSettingsSection('sections')}>
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('bookmarks')}
              value={!!this.props.config.isBookmarksEnabled}
              onChange={val => this.setOption('isBookmarksEnabled', val)}
            />
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('history')}
              value={!!this.props.config.isHistoryEnabled}
              onChange={val => this.setOption('isHistoryEnabled', val)}
            />
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('search.title')}
              value={!!this.props.config.isSearchEnabled}
              onChange={val => this.setOption('isSearchEnabled', val)}
            />
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('last')}
              value={!!this.props.config.isLastEnabled}
              onChange={val => this.setOption('isLastEnabled', val)}
            />
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('reminders.title')}
              value={!!this.props.config.isRemindersEnabled}
              onChange={val => this.setOption('isRemindersEnabled', val)}
            />
            <FormRowToggleComponent
              card
              rowHeight={rowHeight}
              label={t('events.title')}
              value={this.props.config.isEventsEnabled !== false}
              onChange={val => this.setOption('isEventsEnabled', val)}
            />
            <SettingsSelectRow
              rowHeight={rowHeight}
              label={t('profile.initialView')}
              value={t(`${this.props.config.initialRouteName}`.replace('Stack', ''))}
              onSelect={route => this.setOption('initialRouteName', route)}
              options={[
                { value: 'historyStack', label: t('history'), disabled: !this.props.config.isHistoryEnabled },
                { value: 'bookmarksStack', label: t('bookmarks'), disabled: !this.props.config.isBookmarksEnabled },
                { value: 'mailStack', label: t('mail') },
              ]}
            />
          </SettingsSection>
          <SettingsSection
            title={t('profile.llm.title') || 'LLM Asistent'}
            open={this.settingsSectionOpen('llm')}
            onToggle={() => this.toggleSettingsSection('llm')}>
          <FormRowToggleComponent
            card
              rowHeight={rowHeight}
            label={t('profile.llm.enable') || 'Povolit LLM podporu'}
            value={!!this.props.config.isLlmEnabled}
            onChange={val => this.setOption('isLlmEnabled', val)}
          />
          {this.props.config.isLlmEnabled && (
            <View>
              <FormRowToggleComponent
                card
              rowHeight={rowHeight}
                label={t('profile.llm.showUserAvatars') || 'Zobrazovat avatary uživatelů'}
                value={this.props.config.isLlmUserAvatarsEnabled !== undefined ? !!this.props.config.isLlmUserAvatarsEnabled : true}
                onChange={val => this.setOption('isLlmUserAvatarsEnabled', val)}
              />
              <SettingsSelectRow
                rowHeight={rowHeight}
                label={t('profile.llm.provider') || 'Připojení'}
                value={this.llmProviderLabel()}
                onSelect={next => this.onChangeLlmProvider(next)}
                options={[
                  { value: 'lumo', label: this.llmProviderLabel('lumo') },
                  { value: 'openrouter', label: this.llmProviderLabel('openrouter') },
                  { value: 'openai', label: this.llmProviderLabel('openai') },
                ]}
              />
              {this.llmProvider() === 'openai' && (
                <View
                  ref={ref => {
                    this.endpointField = ref
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    height: rowHeight,
                    overflow: 'hidden',
                    backgroundColor: theme.colors.surface,
                    borderRadius: 0,
                    marginBottom: theme.metrics.blocks.small,
                    paddingHorizontal: theme.metrics.blocks.medium,
                  }}>
                  <TextInput
                    value={this.state.openaiBaseUrl ?? this.props.config.openaiBaseUrl}
                    onChangeText={val => this.setState({ openaiBaseUrl: val })}
                    onFocus={() => this.focusLlmField(this.endpointField)}
                    onBlur={() => this.persistOpenAiCredentials()}
                    placeholder={t('profile.llm.endpointPlaceholder') || 'https://api.openai.com/v1'}
                    placeholderTextColor={theme.colors.faded}
                    style={{
                      flex: 1,
                      color: theme.colors.text,
                      fontSize: theme.metrics.fontSizes.p,
                      paddingVertical: 8,
                    }}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                  />
                </View>
              )}
              {this.llmProvider() !== 'lumo' && (
              <View
                ref={ref => {
                  this.apiKeyField = ref
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  height: rowHeight,
                  overflow: 'hidden',
                  backgroundColor: theme.colors.surface,
                  borderRadius: 0,
                  marginBottom: theme.metrics.blocks.small,
                  paddingHorizontal: theme.metrics.blocks.medium,
                }}>
                <TextInput
                  value={this.llmProvider() === 'openai' ? this.state.openaiApiKey : this.state.openRouterApiKey}
                  onChangeText={val =>
                    this.setState(this.llmProvider() === 'openai' ? { openaiApiKey: val } : { openRouterApiKey: val })
                  }
                  onFocus={() => this.focusLlmField(this.apiKeyField)}
                  onBlur={() =>
                    this.llmProvider() === 'openai'
                      ? this.setOption('openaiApiKey', this.state.openaiApiKey)
                      : this.setOption('openRouterApiKey', this.state.openRouterApiKey)
                  }
                  placeholder={
                    this.llmProvider() === 'openai'
                      ? t('profile.llm.openaiApiKeyPlaceholder') || 'sk-...'
                      : t('profile.llm.apiKeyPlaceholder') || 'sk-or-v1-...'
                  }
                  placeholderTextColor={theme.colors.faded}
                  secureTextEntry={true}
                  style={{
                    flex: 1,
                    color: theme.colors.text,
                    fontSize: theme.metrics.fontSizes.p,
                    paddingVertical: 8,
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  onPress={async () => {
                    if (this.llmProvider() === 'openai') {
                      await this.persistOpenAiCredentials()
                    } else {
                      await this.setOption('openRouterApiKey', this.state.openRouterApiKey)
                    }
                    await this.fetchModels()
                  }}
                  disabled={this.state.isFetchingModels}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 0,
                    marginLeft: 8,
                  }}>
                  {this.state.isFetchingModels ? (
                    <ActivityIndicator size="small" color={theme.colors.primary} />
                  ) : (
                    <Text
                      style={{
                        color: theme.colors.primary,
                        fontSize: theme.metrics.fontSizes.small,
                        fontWeight: 'bold',
                      }}>
                      {(this.state.models?.length || 0) > 0
                        ? t('profile.llm.refreshModels') || 'Aktualizovat'
                        : t('profile.llm.fetchModels') || 'Načíst modely'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
              )}

              {/* Error banner */}
              {this.state.llmError ? (
                <View
                  style={{
                    height: rowHeight,
                    overflow: 'hidden',
                    backgroundColor: theme.colors.surface,
                    borderRadius: 0,
                    marginBottom: theme.metrics.blocks.small,
                    paddingHorizontal: theme.metrics.blocks.medium,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}>
                  <Icon
                    name="alert-triangle"
                    size={16}
                    color={theme.colors.accent}
                    style={{ marginRight: 8 }}
                  />
                  <Text
                    selectable
                    style={{
                      color: theme.colors.accent,
                      fontSize: theme.metrics.fontSizes.small,
                      flex: 1,
                    }}>
                    {this.state.llmError}
                  </Text>
                </View>
              ) : null}

              {this.llmProvider() === 'lumo' ? (
                <>
                  <TouchableOpacity
                    onPress={async () => {
                      let models = this.state.models || []
                      const hasLumo = models.some(m => isProtonModel(m.id))
                      if (models.length === 0 || !hasLumo) {
                        models = (await this.fetchModels()) || []
                      }
                      if (models.length > 0) {
                        this.setState({ models, isModelPickerVisible: true })
                      }
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      height: rowHeight,
                      overflow: 'hidden',
                      backgroundColor: theme.colors.surface,
                      borderRadius: 0,
                      marginBottom: theme.metrics.blocks.small,
                      paddingHorizontal: theme.metrics.blocks.medium,
                    }}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text
                        style={{
                          color: theme.colors.faded,
                          fontSize: theme.metrics.fontSizes.small - 1,
                        }}>
                        {t('profile.llm.selectedModel') || 'Model'}:
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={{
                          color: theme.colors.text,
                          fontSize: theme.metrics.fontSizes.p,
                          fontWeight: '600',
                          marginTop: 2,
                        }}>
                        {this.props.config.selectedLlmModelName || canonicalLumoModelName(this.props.config.selectedLlmModel)}
                      </Text>
                    </View>
                    <Icon name="chevron-right" size={20} color={theme.colors.faded} />
                  </TouchableOpacity>
                  <LlmLumoQuota modelId={this.props.config.selectedLlmModel} />
                </>
              ) : (this.llmProvider() !== 'openai' ||
                (!!((this.state.openaiBaseUrl ?? this.props.config.openaiBaseUrl) || '').trim() && !!(this.state.openaiApiKey || '').trim())) && (
              <TouchableOpacity
                onPress={async () => {
                  let models = this.state.models || []
                  if (models.length === 0) {
                    models = (await this.fetchModels()) || []
                  }
                  if (models.length > 0) {
                    this.setState({ models, isModelPickerVisible: true })
                  }
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  height: rowHeight,
                  overflow: 'hidden',
                  backgroundColor: theme.colors.surface,
                  borderRadius: 0,
                  marginBottom: theme.metrics.blocks.small,
                  paddingHorizontal: theme.metrics.blocks.medium,
                }}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text
                    style={{
                      color: theme.colors.faded,
                      fontSize: theme.metrics.fontSizes.small - 1,
                    }}>
                    {t('profile.llm.selectedModel') || 'Model'}:
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{
                      color: this.props.config.selectedLlmModel ? theme.colors.text : theme.colors.faded,
                      fontSize: theme.metrics.fontSizes.p,
                      fontWeight: '600',
                      marginTop: 2,
                    }}>
                    {this.props.config.selectedLlmModelName ||
                      this.props.config.selectedLlmModel ||
                      t('profile.llm.selectModel') ||
                      'Vyberte model...'}
                  </Text>
                </View>
                <Icon name="chevron-right" size={20} color={theme.colors.faded} />
              </TouchableOpacity>
              )}

              {/* System Prompt Row */}
              <TouchableOpacity
                onPress={() => this.setState({ isSystemPromptDialogVisible: true })}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  height: rowHeight,
                  overflow: 'hidden',
                  backgroundColor: theme.colors.surface,
                  borderRadius: 0,
                  marginBottom: theme.metrics.blocks.small,
                  paddingHorizontal: theme.metrics.blocks.medium,
                }}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text
                    style={{
                      color: theme.colors.text,
                      fontSize: theme.metrics.fontSizes.p,
                    }}>
                    {t('llm.systemPrompt') || 'Systémový prompt'}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{
                      color: theme.colors.faded,
                      fontSize: theme.metrics.fontSizes.small,
                      marginTop: 2,
                    }}>
                    {this.context?.config?.llmSystemPrompt?.trim()
                      ? t('profile.llm.systemPromptCustom') || 'Vlastní instrukce'
                      : t('profile.llm.systemPromptDefault') || 'Výchozí instrukce pro model'}
                  </Text>
                </View>
                <Icon name="chevron-right" size={20} color={theme.colors.faded} />
              </TouchableOpacity>
            </View>
          )}
          </SettingsSection>
        </ScrollView>
        <LlmModelPickerDialog
          isVisible={!!this.state.isModelPickerVisible}
          models={this.state.models || []}
          catalog={this.llmProvider()}
          isLoading={!!this.state.isFetchingModels}
          loadError={this.state.llmError}
          selectedModelId={this.props.config.selectedLlmModel || ''}
          onReload={() => {
            void this.fetchModels({ keepSelection: true })
          }}
          onSelect={model => this.onSelectModel(model)}
          onCancel={() => this.setState({ isModelPickerVisible: false })}
        />
        <LlmSystemPromptDialog
          isVisible={!!this.state.isSystemPromptDialogVisible}
          initialPrompt={this.props.config.llmSystemPrompt}
          onSave={async prompt => {
            await this.setOption('llmSystemPrompt', prompt)
            this.setState({ isSystemPromptDialogVisible: false })
          }}
          onCancel={() => this.setState({ isSystemPromptDialogVisible: false })}
        />
        <FilterSettingsDialog />
        <Modal
          visible={!!this.state.isDiscussionCacheClubsVisible}
          animationType="slide"
          transparent={false}
          onRequestClose={() => this.setState({ isDiscussionCacheClubsVisible: false })}>
          <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', height: 50 }}>
              <TouchableRipple
                rippleColor={theme.colors.ripple}
                onPress={() => this.setState({ isDiscussionCacheClubsVisible: false })}
                style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="arrow-left" size={24} color={theme.colors.primary} />
              </TouchableRipple>
              <Text numberOfLines={1} style={{ flex: 1, color: theme.colors.text, fontSize: theme.metrics.fontSizes.p }}>
                {t('profile.discussionCacheClubs')}
              </Text>
            </View>
            <FlatList
              style={{ flex: 1 }}
              data={this.state.discussionCacheReport?.clubs || []}
              keyExtractor={item => item.id}
              nestedScrollEnabled={true}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 60 + androidStackBottomInset }}
              ListEmptyComponent={
                <Text
                  style={{
                    color: theme.colors.faded,
                    fontSize: theme.metrics.fontSizes.p,
                    paddingHorizontal: theme.metrics.blocks.medium,
                  }}>
                  {t('profile.discussionCacheEmpty')}
                </Text>
              }
              renderItem={({ item: club }) => {
                  const confirming = this.state.confirmingCacheClubId === club.id
                  return (
                    <TouchableRipple
                      key={club.id}
                      rippleColor={theme.colors.ripple}
                      onPress={() => this.onCachedClubPress(club.id)}>
                      <View
                        style={{
                          backgroundColor: theme.colors.surface,
                          marginBottom: theme.metrics.blocks.small,
                          paddingHorizontal: theme.metrics.blocks.medium,
                          paddingVertical: theme.metrics.blocks.small,
                          borderLeftWidth: 3,
                          borderLeftColor: confirming ? '#DC2626' : theme.colors.surface,
                        }}>
                        <Text numberOfLines={2} style={{ color: theme.colors.text, fontSize: theme.metrics.fontSizes.p }}>
                          {club.name}
                        </Text>
                        <Text style={{ color: confirming ? '#DC2626' : theme.colors.faded, fontSize: theme.metrics.fontSizes.small, marginTop: 2 }}>
                          {confirming
                            ? t('profile.discussionCacheDeleteAgain')
                            : `${this.czechCount(
                                club.posts,
                                t('profile.discussionCachePostOne'),
                                t('profile.discussionCachePostFew').replace('%s', String(club.posts)),
                                t('profile.discussionCachePostMany').replace('%s', String(club.posts)),
                              )}${club.from ? ` · ${club.to ? `${club.from} – ${club.to}` : club.from}` : ''}`}
                        </Text>
                      </View>
                    </TouchableRipple>
                  )
              }}
            />
          </SafeAreaView>
        </Modal>
      </View>
    )
  }
}

export function SettingsView({ navigation }: Pick<Props, 'navigation'>) {
  const config = useAppSelector(selectSettings)
  const dispatch = useAppDispatch()
  return <SettingsScreen navigation={navigation} config={config} dispatch={dispatch} />
}
