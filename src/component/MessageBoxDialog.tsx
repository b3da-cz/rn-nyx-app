import { settingsGeneration } from '../settings/persistence'
import { clearSentDraft, flushMessageDrafts, hydrateMessageDrafts, openMailDraft, readMessageDraft, rememberDraft } from '../store/messageDraftActions'
import type { AppDispatch } from '../store/store'
import type { SharedData } from '../lib/shareReceiver'
import React, { Component } from 'react'
import {
  ActivityIndicator,
  AppState,
  View,
  ScrollView,
  Image,
  LayoutAnimation,
  Keyboard,
  Dimensions,
  PixelRatio,
  StyleSheet,
  Modal,
} from 'react-native'
import { Badge, Button, Dialog, FAB, Text, TextInput, IconButton, Menu, Divider, Portal } from 'react-native-paper'
import { Bugfender } from '@bugfender/rn-bugfender'
import { ButtonComponent, confirm, SafeBottom, UserRowComponent } from '../component'
import ImageResizer from '@bam.tech/react-native-image-resizer'
import {
  useTheme,
  type Theme,
  isUploadVideoTagEnabled,
  isFileEmbedded,
  isUploadTooLarge,
  uploadSizeLabel,
  createIssue,
  LayoutAnimConf,
  JPEG_QUALITY_DEFAULT,
  JPEG_QUALITY_PERCENTS,
  pickFileAndResizeJpegs,
  isVideoUpload,
  videoTagFromUpload,
  isResizableImageUpload,
  jpegUploadName,
  clampJpegQuality,
  t,
  Nyx,
  Storage,
  asFileUri,
  keyboardLift,
  showNotificationBanner,
  clubDraftKey,
  mailDraftKey,
  DraftBucket,
} from '../lib'

import { useAppSelector } from '../store/hooks'
import { selectSettings } from '../store/settings'

type Props = {
  dispatch: AppDispatch
  nyx: Nyx
  isVisible: boolean
  params: { discussionId?: number; mailRecipient?: string; isGitIssue?: boolean }
  fabBackgroundColor?: string
  fabBottomPosition?: number
  fabTopPosition?: number
  fabIcon?: string
  onSend: (keepOpen?: boolean) => void
  onDismiss?: Function
}
type State = {
  areDetailsShown: boolean
  isDialogVisible: boolean
  isFetching: boolean
  isUploading: boolean
  embeddingFileId: number | null
  isMenuVisible: boolean
  isQualityMenuVisible: boolean
  issueTitle: string
  selectedSize: string | number
  selectedQuality: number
  message: string
  msgBoxSelection: { start: number; end: number }
  uploadedFiles: any[]
  users: any[]
  searchPhrase: string
  selectedRecipient?: string
  lastTypingNotificationTs: number
  keyboardHeight: number
  keyboardVisible: boolean
}
type ComposerProps = Props & {
  theme: Theme
  uploadVideoTagEnabled: boolean
  isBottomTabs: boolean
}

export const MessageBoxDialog = React.forwardRef<MessageBoxDialogInstance, Props>((props, ref) => {
  const theme = useTheme()
  const uploadVideoTagEnabled = useAppSelector(state => isUploadVideoTagEnabled(selectSettings(state)))
  const isBottomTabs = useAppSelector(state => selectSettings(state).isBottomTabs)
  return <Composer {...props} ref={ref} {...{ theme, uploadVideoTagEnabled, isBottomTabs }} />
})
MessageBoxDialog.displayName = 'MessageBoxDialog'

export type MessageBoxDialogInstance = Composer

class Composer extends Component<ComposerProps, State> {
  state: Readonly<State>
  refMsgBox: any
  refScroll: any
  sizes: any
  keyboardShowSub?: { remove: () => void }
  keyboardHideSub?: { remove: () => void }
  dimensionsSub?: { remove: () => void }
  overlayRef: any
  kbTimers: Array<ReturnType<typeof setTimeout>>
  alive = true
  messageText = ''
  readonly draftGeneration = settingsGeneration()
  draftRecipient?: string
  draftEpoch = 0
  clubDraftReady?: Promise<void>
  mailQueue: Promise<void> = Promise.resolve()
  appStateSub?: { remove: () => void }
  openedFocus = false
  _isUploadingCustomFile = false
  constructor(props) {
    super(props)
    this.state = {
      areDetailsShown: false,
      isDialogVisible: false,
      isFetching: false,
      isUploading: false,
      embeddingFileId: null,
      isMenuVisible: false,
      isQualityMenuVisible: false,
      issueTitle: '',
      selectedSize: 'Original',
      selectedQuality: JPEG_QUALITY_DEFAULT,
      message: '',
      msgBoxSelection: { start: 0, end: 0 },
      uploadedFiles: [],
      users: [],
      searchPhrase: '',
      selectedRecipient: undefined,
      lastTypingNotificationTs: 0,
      keyboardHeight: 0,
      keyboardVisible: false,
    }
    this.refMsgBox = null
    this.refScroll = null
    this.overlayRef = null
    this.kbTimers = []
    this.sizes = [
      { title: 'Original', value: 'Original' },
      { title: null, value: null },
      { title: '1920px', value: 1920 },
      { title: '1366px', value: 1366 },
      { title: '900px', value: 900 },
      { title: '600px', value: 600 },
      { title: '400px', value: 400 },
      { title: '320px', value: 320 },
      { title: '240px', value: 240 },
    ]
  }

  componentDidMount() {
    this.keyboardShowSub = Keyboard.addListener('keyboardDidShow', e => {
      this.kbEvent = e
      this.scheduleKeyboardSync()
    })
    this.keyboardHideSub = Keyboard.addListener('keyboardDidHide', () => {
      this.kbEvent = null
      this.clearKeyboardSync()
      if (this.state.keyboardHeight !== 0 || this.state.keyboardVisible) {
        this.setState({ keyboardHeight: 0, keyboardVisible: false })
      }
    })
    this.dimensionsSub = Dimensions.addEventListener('change', () => {
      if (this.kbEvent) {
        this.scheduleKeyboardSync()
      }
    })
    this.loadUploadSettings()
    this.appStateSub = AppState.addEventListener('change', this.onAppStateChange)
    this.ensureClubDraft()
  }

  kbEvent: any = null

  clearKeyboardSync() {
    this.kbTimers.forEach(clearTimeout)
    this.kbTimers = []
  }

  scheduleKeyboardSync() {
    this.clearKeyboardSync()
    if (!this.state.isDialogVisible) {
      return
    }
    this.syncKeyboardInset()
    // The first Android event often arrives before the visible frame settles.
    // Rotation fixes it because the next event is measured after layout.
    this.kbTimers = [50, 200, 500].map(ms => setTimeout(() => this.syncKeyboardInset(), ms))
  }

  syncKeyboardInset = () => {
    if (!this.alive) {
      return
    }
    const metrics = this.kbEvent?.endCoordinates || (Keyboard.isVisible() ? Keyboard.metrics() : null)
    if (!metrics || !this.state.isDialogVisible) {
      return
    }
    const apply = (inset: number) => {
      if (!this.alive) {
        return
      }
      if (inset !== this.state.keyboardHeight || !this.state.keyboardVisible) {
        this.setState({ keyboardHeight: inset, keyboardVisible: true })
      }
    }
    const windowHeight = Dimensions.get('window').height
    const screenHeight = Dimensions.get('screen').height
    const node = this.overlayRef
    if (!node?.measureInWindow) {
      apply(keyboardLift({ containerY: 0, containerHeight: windowHeight, windowHeight, screenHeight, frame: metrics }))
      return
    }
    node.measureInWindow((_x: number, y: number, _w: number, height: number) => {
      if (!height) {
        return
      }
      apply(
        keyboardLift({
          containerY: y,
          containerHeight: height,
          windowHeight,
          screenHeight,
          frame: metrics,
        }),
      )
    })
  }

  async loadUploadSettings() {
    try {
      const settings = await Storage.getUploadSettings()
      if (settings) {
        this.setState({
          selectedSize: settings.size !== undefined ? settings.size : this.state.selectedSize,
          selectedQuality: settings.quality !== undefined ? settings.quality : this.state.selectedQuality,
        })
      }
    } catch (_) {}
  }

  componentWillUnmount() {
    this.alive = false
    this.clearKeyboardSync()
    this.keyboardShowSub?.remove()
    this.keyboardHideSub?.remove()
    this.dimensionsSub?.remove()
    this.appStateSub?.remove()
    this.flushDrafts()
  }

  componentDidUpdate(prevProps, prevState) {
    if (prevProps.params.discussionId !== this.props.params.discussionId) {
      this.messageText = ''
      this.setState({ message: '' })
      this.draftEpoch += 1
      this.clubDraftReady = undefined
      this.ensureClubDraft()
    }
    if (this.state.isDialogVisible && !prevState.isDialogVisible && (this.kbEvent || Keyboard.isVisible())) {
      if (!this.kbEvent && Keyboard.metrics()) {
        this.kbEvent = { endCoordinates: Keyboard.metrics() }
      }
      this.scheduleKeyboardSync()
    }
  }

  private sharedContentQueue: Promise<void> = Promise.resolve()

  openSharedContent(share: SharedData) {
    this.sharedContentQueue = this.sharedContentQueue.then(async () => {
      if (!this.alive) return
      await new Promise<void>(resolve => this.showDialog(false, resolve))
      if (this.isMailComposer()) await this.mailQueue
      if (!this.alive) return
      if (share.text) await this.addText(share.text)
      if (share.file) await this.uploadCustomFile(share.file)
    }).catch(error => console.warn(error))
    return this.sharedContentQueue
  }

  openMailReply(recipient: string) {
    this.showDialog(false, undefined, recipient)
  }

  showDialog(isFromFab = false, afterOpen?: () => void, replyRecipient?: string) {
    this.openedFocus = false
    const recipient = replyRecipient ?? this.props.params.mailRecipient
    if (recipient?.length && !isFromFab) {
      this.setMailRecipient(recipient, '')
    }
    this.setState({ isDialogVisible: true }, afterOpen)
    this.loadUploadSettings()
    this.fetchUploadedFiles()
    setTimeout(() => this.refMsgBox?.focus(), 100)
  }

  setMsgBoxCursorPosition(index, andFocus) {
    this.refMsgBox?.setNativeProps({
      selection: {
        start: index,
        end: index,
      },
    })
    if (andFocus) {
      this.refMsgBox?.focus()
    }
  }

  onAppStateChange = (state: string) => {
    if (state !== 'background' && state !== 'inactive') {
      return
    }
    this.flushDrafts()
  }

  isMailComposer() {
    return !(this.props.params.discussionId && this.props.params.discussionId > 0) && !this.props.params.isGitIssue
  }

  draftBucket(): DraftBucket | null {
    if (this.props.params.discussionId && this.props.params.discussionId > 0) {
      return 'club'
    }
    if (this.isMailComposer()) {
      return 'mail'
    }
    return null
  }

  draftKey(): string {
    const bucket = this.draftBucket()
    if (bucket === 'club') {
      return clubDraftKey(this.props.params.discussionId)
    }
    if (bucket === 'mail') {
      return mailDraftKey(this.draftRecipient)
    }
    return ''
  }

  ensureClubDraft(): Promise<void> {
    if (this.clubDraftReady) {
      return this.clubDraftReady
    }
    const key = clubDraftKey(this.props.params.discussionId)
    const epoch = this.draftEpoch
    if (!key) {
      this.clubDraftReady = Promise.resolve()
      return this.clubDraftReady
    }
    this.clubDraftReady = this.props.dispatch(hydrateMessageDrafts(this.draftGeneration))
      .then(loaded => {
        if (!loaded) this.clubDraftReady = undefined
        if (!this.alive || epoch !== this.draftEpoch || this.messageText) {
          return
        }
        const text = this.props.dispatch(readMessageDraft(this.draftGeneration, 'club', key))
        if (!text || this.messageText) {
          return
        }
        this.messageText = text
        this.setState({ message: text })
      })
      .catch(error => console.warn('message draft', error))
    return this.clubDraftReady
  }

  persistOpenDraft() {
    const bucket = this.draftBucket()
    const key = this.draftKey()
    if (!bucket || !key) {
      return
    }
    this.props.dispatch(rememberDraft(this.draftGeneration, bucket, key, this.messageText))
  }

  flushDrafts() {
    void this.props.dispatch(flushMessageDrafts(this.draftGeneration))
  }

  setMailRecipient(recipient: string, searchPhrase: string) {
    const previousKey = mailDraftKey(this.draftRecipient)
    const key = mailDraftKey(recipient)
    this.draftRecipient = recipient
    if (previousKey === key) {
      this.setState({ selectedRecipient: recipient, searchPhrase, users: [] })
      return
    }

    const epoch = ++this.draftEpoch
    this.messageText = this.props.dispatch(openMailDraft(this.draftGeneration, previousKey, recipient, this.messageText))
    this.setState({ selectedRecipient: recipient, searchPhrase, users: [], message: this.messageText })
    this.mailQueue = this.props.dispatch(hydrateMessageDrafts(this.draftGeneration)).then(() => {
      if (!this.alive || epoch !== this.draftEpoch) return
      const text = this.props.dispatch(readMessageDraft(this.draftGeneration, 'mail', key))
      if (text !== this.messageText) {
        this.messageText = text
        this.setState({ message: text })
      }
    })
  }

  onMessageChange(val: string) {
    this.messageText = val
    this.setState({ message: val })
    this.persistOpenDraft()
    this.sendTypingNotification()
  }

  async sendTypingNotification() {
    const now = +new Date()
    if (this.state.selectedRecipient && now > this.state.lastTypingNotificationTs + 5000) {
      this.setState({ lastTypingNotificationTs: now })
      await this.props.nyx.api.sendTypingNotification(this.state.selectedRecipient)
    }
  }

  async fetchUploadedFiles() {
    try {
      const res = await this.props.nyx.api.getWaitingFiles(this.props.params?.discussionId ?? 0)
      if (res?.waiting_files) {
        this.setState(prev => {
          const existingIds = new Set((res.waiting_files || []).map((f: any) => f.id))
          const justUploaded = (prev.uploadedFiles || []).filter((f: any) => !existingIds.has(f.id))
          return {
            uploadedFiles: [...res.waiting_files, ...justUploaded],
          }
        })
      }
    } catch (e) {
      console.warn('[MessageBoxDialog] fetchUploadedFiles error:', e)
    }
  }

  async searchUsername(searchPhrase) {
    this.setState({ isFetching: true, searchPhrase })
    const res = await this.props.nyx.api.search(searchPhrase, false, true)
    LayoutAnimation.configureNext(LayoutAnimConf.easeInEaseOut)
    if (res?.exact) {
      this.setState({ isFetching: false, users: [...res.exact, ...(res.friends || []), ...(res.others || [])] })
    } else if (!searchPhrase || searchPhrase?.length === 0) {
      this.setState({ isFetching: false, users: [] })
    }
    // this.setState({ isFetching: false })
  }

  async selectRecipient(user) {
    LayoutAnimation.configureNext(LayoutAnimConf.easeInEaseOut)
    this.setMailRecipient(user.username, user.username)
  }

  selectSize = size => {
    this.setState({ selectedSize: size, isMenuVisible: false, isQualityMenuVisible: false })
    Storage.setUploadSettings({ size, quality: this.state.selectedQuality })
  }

  selectQuality = quality => {
    this.setState({ selectedQuality: quality, isQualityMenuVisible: false, isMenuVisible: false })
    Storage.setUploadSettings({ size: this.state.selectedSize, quality })
  }

  rejectIfTooLarge(size?: number | null) {
    if (!isUploadTooLarge(size)) {
      return false
    }
    showNotificationBanner({
      title: t('error'),
      body: `${t('profile.fileTooLarge')}`.replace('%s', uploadSizeLabel(size as number)),
      tintColor: '#d81919',
      textColor: '#FFFFFF',
      icon: 'alert-circle',
    })
    return true
  }

  messageWithVideoTag(message: string, uploaded: { url?: string; mimetype?: string; type?: string; filename?: string; name?: string }) {
    if (!this.props.uploadVideoTagEnabled || !isVideoUpload(uploaded)) {
      return message
    }
    const tag = videoTagFromUpload(uploaded)
    if (!tag) {
      return message
    }
    return `${message}${message?.length > 0 ? '\n' : ''}${tag}`
  }

  applyUploadedFile(uploaded: any, epoch: number) {
    if (!this.alive || this.draftGeneration !== settingsGeneration()) return
    const message = epoch === this.draftEpoch ? this.messageWithVideoTag(this.messageText, uploaded) : this.messageText
    if (message !== this.messageText) {
      this.messageText = message
      this.persistOpenDraft()
    }
    this.setState(current => ({
      isUploading: false,
      uploadedFiles: current.uploadedFiles.some(file => file.id === uploaded.id)
        ? current.uploadedFiles
        : [...current.uploadedFiles, uploaded],
      message: this.messageText,
    }))
  }

  async appendFile() {
    if (this.state.isUploading) {
      return
    }
    try {
      const file = await pickFileAndResizeJpegs(this.state.selectedSize, this.state.selectedQuality)
      if (!file) {
        return
      }
      if (this.rejectIfTooLarge(file.size)) {
        return
      }
      this.setState({ isUploading: true })
      const epoch = this.draftEpoch
      const res = await this.props.nyx.api.uploadFile(file, this.props.params?.discussionId)
      if (res?.id && res.id > 0) {
        LayoutAnimation.configureNext(LayoutAnimConf.easeInEaseOut)
        this.applyUploadedFile({ ...res, size: file.size ?? res.size }, epoch)
        Bugfender.log('INFO', 'upload file ok')
      } else {
        this.setState({ isUploading: false })
        Bugfender.warn('WARNING', 'upload file not ok? ' + (res?.error ? res.error : ''))
      }
    } catch (e) {
      this.setState({ isUploading: false })
      console.warn(e)
    }
  }

  async uploadCustomFile(file: { uri: string; type: string; name: string; size?: number }) {
    if (!file?.uri || this._isUploadingCustomFile) {
      return
    }
    this._isUploadingCustomFile = true
    this.setState({ isUploading: true })
    try {
      let size = this.state.selectedSize
      let quality = this.state.selectedQuality
      try {
        const saved = await Storage.getUploadSettings()
        if (saved) {
          if (saved.size !== undefined) size = saved.size
          if (saved.quality !== undefined) quality = saved.quality
          this.setState({ selectedSize: size, selectedQuality: quality })
        }
      } catch (_) {}
      let targetFile: any = { ...file }
      if (!targetFile.type || targetFile.type === '*/*') {
        const lowerName = (targetFile.name || '').toLowerCase()
        if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) targetFile.type = 'image/jpeg'
        else if (lowerName.endsWith('.png')) targetFile.type = 'image/png'
        else if (lowerName.endsWith('.gif')) targetFile.type = 'image/gif'
        else if (lowerName.endsWith('.webp')) targetFile.type = 'image/webp'
        else if (lowerName.endsWith('.mp4')) targetFile.type = 'video/mp4'
      }
      if (isResizableImageUpload(targetFile) && size !== 'Original') {
        const dim = Number(size)
        if (Number.isFinite(dim) && dim > 0) {
          try {
            const resized = await ImageResizer.createResizedImage(
              targetFile.uri,
              dim,
              dim,
              'JPEG',
              clampJpegQuality(quality),
              0,
              undefined,
              false,
              { onlyScaleDown: true },
            )
            if (resized) {
              targetFile = {
                uri: asFileUri(resized.uri, resized.path),
                type: 'image/jpeg',
                name: jpegUploadName(targetFile.name),
                size: resized.size != null ? resized.size : targetFile.size,
              }
            }
          } catch (resizeErr) {
            console.warn('[MessageBoxDialog] Resize error, using original:', resizeErr)
          }
        }
      }
      if (this.rejectIfTooLarge(targetFile.size)) {
        return
      }
      const discId = this.props.params?.discussionId
      const epoch = this.draftEpoch
      const res = await this.props.nyx.api.uploadFile(targetFile, discId)
      if (res?.id && res.id > 0) {
        LayoutAnimation.configureNext(LayoutAnimConf.easeInEaseOut)
        const uploaded = {
          ...res,
          size: targetFile.size != null ? targetFile.size : res.size,
        }
        this.applyUploadedFile(uploaded, epoch)
        Bugfender.log('INFO', 'upload shared file ok')
        await this.fetchUploadedFiles()
      } else {
        this.setState({ isUploading: false })
        Bugfender.warn('WARNING', 'upload shared file not ok? ' + (res?.error ? res.error : ''))
      }
    } catch (e) {
      this.setState({ isUploading: false })
      console.warn(e)
    } finally {
      this._isUploadingCustomFile = false
      this.setState({ isUploading: false })
    }
  }

  async toggleFileEmbed(file) {
    if (!file?.id || this.state.embeddingFileId || this.state.isUploading) {
      return
    }
    const next = !isFileEmbedded(file)
    this.setState({ embeddingFileId: file.id })
    try {
      const res = await this.props.nyx.api.setFileEmbed(file.id, next)
      if (!res || res.error) {
        console.warn('[MessageBoxDialog] setFileEmbed', res)
        return
      }
      this.setState(prev => ({
        uploadedFiles: (prev.uploadedFiles || []).map(item =>
          item.id === file.id ? { ...item, image_embed: next } : item,
        ),
      }))
    } catch (e) {
      console.warn('[MessageBoxDialog] setFileEmbed', e)
    } finally {
      this.setState({ embeddingFileId: null })
    }
  }

  async deleteFile(fileId) {
    const res = await confirm(t('confirm'), `${t('delete.attachment')}?`)
    if (!res) {
      return
    }
    this.setState({ isUploading: true })
    await this.props.nyx.api.deleteFile(fileId)
    LayoutAnimation.configureNext(LayoutAnimConf.easeInEaseOut)
    this.setState({ isUploading: false, uploadedFiles: this.state.uploadedFiles.filter(f => f.id !== fileId) })
  }

  toggleDetail(areDetailsShown) {
    LayoutAnimation.configureNext(LayoutAnimConf.easeInEaseOut)
    this.setState({ areDetailsShown })
  }

  addText(text, addNewline = false) {
    const epoch = this.draftEpoch
    return Promise.all([this.ensureClubDraft(), this.mailQueue]).then(() => {
      if (!this.alive || epoch !== this.draftEpoch) {
        return
      }
      const base = this.messageText || ''
      let extra = text || ''
      const needsNewline = base.length > 0 && extra.length > 0 && !extra.startsWith('\n')
      if ((addNewline || needsNewline) && base.length > 0 && extra.length > 0 && !extra.startsWith('\n')) {
        extra = `\n${extra}`
      }
      this.messageText = `${base}${extra}`
      this.setState({ message: this.messageText })
      this.persistOpenDraft()
    })
  }

  async sendMessage() {
    if (!(this.state.message.length || this.state.uploadedFiles.length)) {
      return
    }
    if (this.state.isFetching || this.draftGeneration !== settingsGeneration()) return
    const sentText = this.messageText
    const bucket = this.draftBucket()
    const key = this.draftKey()
    const epoch = this.draftEpoch
    this.setState({ isFetching: true })
    let res
    try {
      if (bucket === 'club') {
        res = await this.props.nyx.api.postToDiscussion(this.props.params.discussionId!, sentText)
      } else if (bucket === 'mail' && this.draftRecipient) {
        res = await this.props.nyx.api.sendPrivateMessage(this.draftRecipient, sentText)
      } else if (this.props.params.isGitIssue) {
        res = await createIssue(this.state.issueTitle, sentText)
      }
    } catch (error) {
      console.warn(error)
    } finally {
      if (this.alive) this.setState({ isFetching: false })
    }
    if (!res || res.error) return
    if (bucket && key) {
      this.props.dispatch(clearSentDraft(this.draftGeneration, bucket, key, sentText))
      this.flushDrafts()
    }
    if (!this.alive || this.draftGeneration !== settingsGeneration()) return
    if (epoch !== this.draftEpoch || this.messageText !== sentText) {
      this.props.onSend(true)
      return
    }
    this.messageText = ''
    this.clearKeyboardSync()
    this.setState({
      isFetching: false,
      message: '',
      uploadedFiles: [],
      isDialogVisible: false,
      keyboardVisible: false,
      keyboardHeight: 0,
    })
    this.props.onSend()
  }

  dismissDialog() {
    this.flushDrafts()
    this.clearKeyboardSync()
    this.setState({ isDialogVisible: false, keyboardVisible: false, keyboardHeight: 0 })
    typeof this.props.onDismiss === 'function' && this.props.onDismiss()
  }

  render() {
    if (!this.props.theme.colors.ripple) {
      return null // todo ios
    }
    const { isVisible, params } = this.props
    const {
      areDetailsShown,
      isDialogVisible,
      isFetching,
      isMenuVisible,
      isQualityMenuVisible,
      isUploading,
      embeddingFileId,
      issueTitle,
      message,
      searchPhrase,
      selectedRecipient,
      selectedSize,
      selectedQuality,
      uploadedFiles,
      users,
      keyboardHeight,
      keyboardVisible,
    } = this.state
    const {
      colors,
      metrics: { blocks, fontSizes },
    } = this.props.theme
    const windowHeight = Dimensions.get('window').height
    const detailScale = PixelRatio.getFontScale() || 1
    const detailSize = fontSizes.p * detailScale
    const detailLine = Math.ceil(detailSize * 1.35)
    const isAnyMenuVisible = isMenuVisible || isQualityMenuVisible
    // Just enough to keep the icon row above the keys. 72 left a gap of post text.
    const actionRowShift = keyboardVisible ? 42 : 0
    // Explicit 50px row, about one fifth shorter.
    const footerHeight = 40
    // Closed keyboard: cap the whole card so a long message cannot push the
    // surface past the icon row into the nav area (that tail grew up to ~80px).
    const dialogMaxHeight = keyboardVisible
      ? Math.max(160, windowHeight - Math.max(0, keyboardHeight) - actionRowShift - 16)
      : isAnyMenuVisible
      ? windowHeight * 0.69
      : windowHeight - 96
    const dialog = (
        <Dialog
          visible={isDialogVisible}
          onDismiss={() => this.dismissDialog()}
          style={
            keyboardVisible
              ? {
                  position: 'absolute',
                  left: 5,
                  right: 5,
                  bottom: Math.max(0, keyboardHeight) + actionRowShift,
                  marginTop: 0,
                  marginBottom: 0,
                  marginHorizontal: 0,
                  maxHeight: dialogMaxHeight,
                  zIndex: 1,
                }
              : {
                  marginLeft: 5,
                  marginRight: 5,
                  marginTop: 5,
                  marginBottom: 0,
                  marginVertical: 0,
                  paddingBottom: 0,
                  maxHeight: dialogMaxHeight,
                  overflow: 'hidden',
                  zIndex: 1,
                }
          }
        >
          <Dialog.ScrollArea
            style={{
              paddingLeft: 5,
              paddingRight: 5,
              paddingTop: 5,
              paddingBottom: 0,
              flexGrow: 0,
              maxHeight: dialogMaxHeight - footerHeight,
            }}
          >
            <ScrollView
              ref={r => (this.refScroll = r)}
              keyboardDismissMode={'on-drag'}
              keyboardShouldPersistTaps={'always'}
              automaticallyAdjustKeyboardInsets={false}
              onContentSizeChange={() => {
                if (keyboardVisible) {
                  this.refScroll?.scrollToEnd({ animated: false })
                }
              }}
            >
              {!!params?.isGitIssue && (
                <TextInput
                  numberOfLines={1}
                  textAlignVertical={'center'}
                  selectionColor={colors.primary}
                  onChangeText={val => this.setState({ issueTitle: val })}
                  value={`${issueTitle}`}
                  placeholder={selectedRecipient || `${t('title')} ..`}
                  style={{
                    marginBottom: -2,
                    zIndex: 1,
                    height: 42,
                  }}
                />
              )}
              {!params?.discussionId && !params.isGitIssue && (
                <View>
                  <TextInput
                    numberOfLines={1}
                    textAlignVertical={'center'}
                    selectionColor={colors.primary}
                    onChangeText={val => this.searchUsername(val)}
                    value={`${searchPhrase}`}
                    placeholder={selectedRecipient || `${t('username')} ..`}
                    style={{
                      marginBottom: -2,
                      zIndex: 1,
                      height: 42,
                    }}
                  />
                  {users?.length > 0 &&
                    users.map(u => (
                      <UserRowComponent key={u.username} user={u} onPress={() => this.selectRecipient(u)} />
                    ))}
                </View>
              )}
              {users.length === 0 && (
                <TextInput
                  ref={r => (this.refMsgBox = r)}
                  multiline={true}
                  textAlignVertical={'top'}
                  // selection={msgBoxSelection}
                  // onSelectionChange={({ nativeEvent: { selection } }) => setMsgBoxSelection(selection)} // portal!! wtf
                  onChangeText={val => this.onMessageChange(val)}
                  value={`${message}`}
                  placeholder={`${t('message')} ..`}
                  style={{ paddingBottom: 0, marginBottom: 0 }}
                />
              )}
            </ScrollView>
          </Dialog.ScrollArea>

          <Dialog.Actions
            style={{
              height: areDetailsShown ? undefined : footerHeight,
              flexDirection: 'column',
              alignItems: 'stretch',
              justifyContent: 'center',
              padding: 0,
              paddingTop: 0,
              paddingBottom: 0,
              margin: 0,
              marginBottom: 0,
              overflow: 'hidden',
            }}
          >
            {areDetailsShown && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  marginTop: 5,
                }}
              >
                <View style={{ alignItems: 'center' }}>
                  <Text allowFontScaling={false} style={{ fontSize: detailSize, lineHeight: detailLine }}>
                    {t('jpegSize')}
                  </Text>
                  <Menu
                    visible={isMenuVisible}
                    statusBarHeight={-150}
                    onDismiss={() => this.setState({ isMenuVisible: false })}
                    anchor={
                      <Button
                        onPress={() =>
                          isUploading ? null : this.setState({ isMenuVisible: true, isQualityMenuVisible: false })
                        }
                        uppercase={false}
                        allowFontScaling={false}
                        contentStyle={{ minHeight: detailLine + 8 }}
                        labelStyle={{ fontSize: detailSize, lineHeight: detailLine }}
                        color={isUploading ? colors.disabled : colors.text}
                      >
                        {`${selectedSize}${selectedSize !== 'Original' ? 'px' : ''}`}
                      </Button>
                    }
                  >
                    {this.sizes.map((s, i) =>
                      !s.value ? (
                        <Divider key={`d${i}`} />
                      ) : (
                        <Menu.Item key={s.value} onPress={() => this.selectSize(s.value)} title={s.title} />
                      ),
                    )}
                  </Menu>
                  <Text allowFontScaling={false} style={{ fontSize: detailSize, lineHeight: detailLine }}>
                    {t('jpegQuality')}
                  </Text>
                  <Menu
                    visible={isQualityMenuVisible}
                    statusBarHeight={-150}
                    onDismiss={() => this.setState({ isQualityMenuVisible: false })}
                    anchor={
                      <Button
                        onPress={() =>
                          isUploading ? null : this.setState({ isQualityMenuVisible: true, isMenuVisible: false })
                        }
                        uppercase={false}
                        allowFontScaling={false}
                        contentStyle={{ minHeight: detailLine + 8 }}
                        labelStyle={{ fontSize: detailSize, lineHeight: detailLine }}
                        color={isUploading ? colors.disabled : colors.text}
                      >
                        {`${selectedQuality}%`}
                      </Button>
                    }
                  >
                    {JPEG_QUALITY_PERCENTS.map(q => (
                      <Menu.Item key={q} onPress={() => this.selectQuality(q)} title={`${q}%`} />
                    ))}
                  </Menu>
                </View>
                <View style={{ flex: 1, minWidth: 0, marginLeft: blocks.medium }}>
                  {uploadedFiles.map(f => {
                    const embedded = isFileEmbedded(f)
                    const embedBusy = embeddingFileId === f.id
                    return (
                      <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Image
                          style={{
                            width: 25,
                            height: 25,
                            marginRight: blocks.medium,
                          }}
                          resizeMode={'cover'}
                          source={{ uri: `https://nyx.cz${f.thumb_url}` }}
                        />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <ButtonComponent
                            icon={'trash-2'}
                            label={`${f.filename}  [${(f.size / 1024).toFixed(2)}kb]`}
                            textAlign={'left'}
                            backgroundColor={'transparent'}
                            fontSize={12}
                            lineHeight={22}
                            paddingHorizontal={0}
                            onPress={() => (isUploading ? null : this.deleteFile(f.id))}
                            color={isUploading ? colors.disabled : colors.text}
                          />
                        </View>
                        {embedBusy ? (
                          <ActivityIndicator size="small" color={colors.primary} style={{ width: 28 }} />
                        ) : (
                          <IconButton
                            icon={embedded ? 'image' : 'link'}
                            size={18}
                            style={{ margin: 0, width: 28, height: 28 }}
                            color={isUploading ? colors.disabled : embedded ? colors.primary : colors.text}
                            disabled={isUploading}
                            accessibilityLabel={embedded ? t('fileEmbed.image') : t('fileEmbed.link')}
                            onPress={() => this.toggleFileEmbed(f)}
                            rippleColor={colors.ripple}
                          />
                        )}
                      </View>
                    )
                  })}
                </View>
              </View>
            )}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                height: footerHeight,
                overflow: 'hidden',
              }}
            >
              {!params?.isGitIssue ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', height: footerHeight, gap: 8 }}>
                  <IconButton
                    icon={'unfold-more-horizontal'}
                    style={{ margin: 0 }}
                    onPress={() => this.toggleDetail(!areDetailsShown)}
                    rippleColor={colors.ripple}
                  />
                  {isUploading ? (
                    <ActivityIndicator size="large" color={colors.primary} style={{ marginRight: 12 }} />
                  ) : (
                    <View style={{ position: 'relative' }}>
                      <IconButton
                        icon={'file'}
                        style={{ margin: 0 }}
                        onPress={() => this.appendFile()}
                        rippleColor={colors.ripple}
                      />
                      {uploadedFiles.length > 0 && (
                        <Badge
                          visible={true}
                          allowFontScaling={false}
                          style={{
                            position: 'absolute',
                            top: 0,
                            right: 0,
                            zIndex: 2,
                            elevation: 3,
                            fontSize: 11,
                            lineHeight: 20,
                          }}
                        >
                          {uploadedFiles.length}
                        </Badge>
                      )}
                    </View>
                  )}
                </View>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', height: footerHeight }}>
                  <Text style={{ fontSize: fontSizes.p }}>Github issue</Text>
                </View>
              )}
              <View
                style={{ height: '70%', width: 1, marginHorizontal: 6, borderLeftWidth: 1, borderColor: colors.disabled }}
              />
              <View
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  flexWrap: 'nowrap',
                  gap: 8,
                }}
              >
                <IconButton
                  icon={'link'}
                  size={18}
                  style={{ margin: 0 }}
                  onPress={() => this.addText('<a href=""></a>', true)}
                  rippleColor={colors.ripple}
                />
                <IconButton
                  icon={'image'}
                  size={18}
                  style={{ margin: 0 }}
                  onPress={() => this.addText('<img src="" title="" alt="">', true)}
                  rippleColor={colors.ripple}
                />
                <IconButton
                  icon={'lock'}
                  size={18}
                  style={{ margin: 0 }}
                  onPress={() => this.addText('<div class="spoiler"></div>', true)}
                  rippleColor={colors.ripple}
                />
                <IconButton
                  icon={'format-bold'}
                  size={18}
                  style={{ margin: 0 }}
                  onPress={() => this.addText('<b></b>', true)}
                  rippleColor={colors.ripple}
                />
                <IconButton
                  icon={'format-italic'}
                  size={18}
                  style={{ margin: 0 }}
                  onPress={() => this.addText('<i></i>', true)}
                  rippleColor={colors.ripple}
                />
                {/*<IconButton*/}
                {/*  icon={'close'}*/}
                {/*  size={17}*/}
                {/*  color={'red'}*/}
                {/*  onPress={() => this.setState({ message: '' })}*/}
                {/*  rippleColor={colors.ripple}*/}
                {/*/>*/}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 8 }}>
                {/*<IconButton icon={'backspace'} size={22} onPress={() => setMessage('')} />*/}
                {isFetching ? (
                  <ActivityIndicator size="large" color={colors.primary} />
                ) : (
                  <IconButton
                    icon={'play'}
                    size={22}
                    style={{ margin: 0 }}
                    color={colors.primary}
                    onPress={() => this.sendMessage()}
                    rippleColor={colors.ripple}
                  />
                )}
              </View>
            </View>
          </Dialog.Actions>
        </Dialog>
    )
    // The mail list already ends above the tab bar. A bottom offset inside that
    // screen lifts the button into the messages. The discussion button is portaled
    // to the window and only clears the tab bar, so this one uses the same anchor.
    const tabLift = this.props.isBottomTabs ? 45 : 0
    const fabBottom = this.props.fabTopPosition === undefined ? (this.props.fabBottomPosition ?? tabLift) : undefined
    return (
      <>
        {isDialogVisible && (
          <Modal
            visible
            transparent
            animationType="none"
            statusBarTranslucent
            navigationBarTranslucent
            onRequestClose={() => this.dismissDialog()}
          >
            <Portal.Host>
              <View
                ref={r => {
                  this.overlayRef = r
                }}
                pointerEvents="box-none"
                style={StyleSheet.absoluteFill}
                onLayout={() => {
                  this.syncKeyboardInset()
                  if (!this.openedFocus) {
                    this.openedFocus = true
                    this.refMsgBox?.focus()
                  }
                }}
              >
                {dialog}
              </View>
            </Portal.Host>
          </Modal>
        )}
        <Portal>
          <SafeBottom>
            {insetBottom => (
              <FAB
                small={this.props.params.isGitIssue}
                style={{
                  position: 'absolute',
                  margin: 16,
                  right: 0,
                  bottom: fabBottom === undefined ? undefined : fabBottom + insetBottom,
                  top: this.props.fabTopPosition,
                  backgroundColor: this.props.fabBackgroundColor || colors.primary,
                }}
                icon={this.props.fabIcon || 'message'}
                visible={isVisible && !isDialogVisible}
                onPress={() => this.showDialog(true)}
              />
            )}
          </SafeBottom>
        </Portal>
      </>
    )
  }
}
