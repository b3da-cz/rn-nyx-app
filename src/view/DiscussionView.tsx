import { DiscussionEventDetail } from '../component/DiscussionEventDetail'
import { beginEventDetailRead } from '../store/eventDetailActions'
import { eventDetailClosed, eventDetailOpened, eventDetailReceived } from '../store/eventDetails'
import { consumeLocalLastRead, hydrateLocalLastRead, toggleLocalLastRead } from '../store/localLastReadActions'
import { nanoid } from '@reduxjs/toolkit'
import { loadDiscussionPage, readDiscussionPageCache, writeDiscussionPage } from '../discussions/discussionPageCache'
import {
  applyDiscussionPostChanges,
  applyMeasuredPostHeights,
  copyDiscussionPosts,
  discussionItemLayout,
  discussionPostOffset,
  withDiscussionUnreadFlags,
} from '../discussions/discussionPostLayout'
import { runSettingsOperation, settingsGeneration } from '../settings/persistence'
import {
  discussionContentPublished, discussionLoadFinished, discussionLoadProgressed, discussionLoadStarted, discussionOlderMissCleared,
  discussionOlderPageRecorded, discussionPostChanged, discussionPageClosed, discussionPageOpened, type DiscussionRequest,
  emptyDiscussionPage,
} from '../store/discussionPages'
import { deleteDiscussionPost } from '../store/discussionPostActions'
import { discussionVisited } from '../store/discussionLists'
import type { AppDispatch } from '../store/store'
import type { SharedData } from '../lib/shareReceiver'
import { getLlmCredentials } from '../settings/persistence'
import React, { Component } from 'react'
import { ActivityIndicator, FlatList, Platform, RefreshControl, ToastAndroid, View } from 'react-native'
import {
  AdvertisementComponent,
  BookmarkCategoriesDialog,
  DiscussionFilterBarComponent,
  DiscussionRightsComponent,
  DiscussionStatsComponent,
  FabComponent,
  FetchProgressComponent,
  MessageBoxDialog,
  type MessageBoxDialogInstance,
  PostComponent,
  androidStackBottomInset,
} from '../component'
import {
  applyRevealedImageLayout,
  applyRevealedImageToPosts,
  applyUnreadFlags,
  assignPostOffsets,
  CLUB_START_POST_ID,
  exactCachedPosts,
  findCachedDiscussion,
  putCachedDiscussion,
  syncCachedPosts,
  updateDiscussionCache,
  filterPostsByAuthor,
  filterPostsByContent,
  getOldestUnreadIndex,
  newerPageScrollIndex,
  OLDER_END_FETCH_LIMIT,
  formatDate,
  getDistinctPosts,
  toGalleryImages,
  galleryImagesFromPosts,
  hasLoadedImageUrl,
  isDiscussionPermitted,
  isLlmAssistantAvailable,
  isListingDiscussion,
  Nyx,
  agentRuleSource,
  parseAgentRule,
  parsePostsContent,
  signedInUsername,
  viewerRightsFromDiscussion,
  FetchProgressEvent,
  preparePosts,
  resolveFetchProgressMode,
  revealImageInPosts,
  t,
  showNotificationBanner,
  Theme,
  toEventDetail,
  wait,
} from '../lib'
import { showGallery } from '../routes/showGallery'
import type { AppSettings } from '../settings/config'
import { discussionViewStyles } from './discussionViewStyles'
import { listScreenStyles } from './listScreenStyles'

type DiscussionPage = typeof emptyDiscussionPage

type Props = {
  config: AppSettings
  nyx?: Nyx
  theme: Theme
  filters: string[]
  blockedUsers: string[]
  scope: string
  page: DiscussionPage
  localLastReadPostId?: number
  readPage: () => DiscussionPage | undefined
  dispatch: AppDispatch
  navigation: any
  id: number
  postId?: number
  bottomInset?: number
  showBoard?: boolean
  showHeader?: boolean
  showReplies?: boolean
  showStats?: boolean
  showRights?: boolean
  jumpToLastSeen?: boolean
  lastSeenPostId?: number
  shareId?: string
  takeShare: () => SharedData | undefined
  onDiscussionFetched: Function
  // onHeaderSwipe: Function,
}
type State = {
  title: string
  discussionId?: string | number
  advertisementOP: any
  board: any[]
  bookmarkCategories: any[]
  lastSeenPostId?: number
  filterText: string
  filterRating: number
  filterUser: string
  hasBoard: boolean
  hasHeader: boolean
  isBooked: boolean
  isCategoryPickerVisible: boolean
  isBoardVisible: boolean
  isHeaderVisible: boolean
  isSubmenuVisible: boolean
  isScreenFocused: boolean
  isMsgBoxVisible: boolean
  isListing: boolean
  listEpoch: number
  initialScrollIndex?: number
}
// todo refactor
export class DiscussionView extends Component<Props> {
  state: Readonly<State>
  _lastSeenPostId?: number
  _sessionInitialLastSeenPostId?: number
  _pendingDiscussion: any = null
  _skipJumpToLastSeen = false
  _clubStartPost: any = null
  _agentPolicy?: { rule: ReturnType<typeof parseAgentRule>; rights: ReturnType<typeof viewerRightsFromDiscussion> }
  _postHeightTimer: ReturnType<typeof setTimeout> | null = null
  _postHeightFlushTimer: ReturnType<typeof setTimeout> | null = null
  _pendingPostHeights = new Map<string, number>()
  _listHeaderHeight = 0
  _pendingScrollPostId: number | string | null = null
  _pendingScrollAppliedOffset: number | null = null
  _pendingScrollTimer: ReturnType<typeof setTimeout> | null = null
  _pendingScrollClearTimer: ReturnType<typeof setTimeout> | null = null
  _pendingScrollDeadline = 0
  _revealQueue: Promise<void> = Promise.resolve()
  refScroll: any
  refMsgBoxDialog: MessageBoxDialogInstance | null = null
  navFocusListener?: Function
  navBlurListener?: Function
  constructor(props) {
    super(props)
    this.state = {
      title: '',
      discussionId: undefined,
      advertisementOP: null,
      board: [],
      bookmarkCategories: [],
      lastSeenPostId: props.lastSeenPostId,
      filterText: '',
      filterRating: 0,
      filterUser: '',
      hasBoard: false,
      hasHeader: false,
      isBooked: false,
      isCategoryPickerVisible: false,
      isBoardVisible: false,
      isHeaderVisible: false,
      isSubmenuVisible: false,
      isMsgBoxVisible: false,
      isListing: false,
      isScreenFocused: true,
      listEpoch: 0,
      initialScrollIndex: undefined,
    }
    this._lastSeenPostId = props.lastSeenPostId ? Number(props.lastSeenPostId) : undefined
    this._sessionInitialLastSeenPostId =
      props.lastSeenPostId && Number(props.lastSeenPostId) > 0 ? Number(props.lastSeenPostId) : undefined
  }

  componentDidMount() {
    const { dispatch, scope, id } = this.props
    const discussionId = String(id)
    dispatch(discussionPageOpened({ scope, discussionId }))
    dispatch(eventDetailOpened({ key: discussionId, scope, revision: nanoid() }))
    this.markDiscussionVisited()
    this.navFocusListener = this.props.navigation.addListener('focus', () => {
      this.setState({ isScreenFocused: true })
      if (!this.state.isMsgBoxVisible) {
        this.setState({ isSubmenuVisible: true })
      }
      this.revealLoadedPlaceholders()
      this.props.dispatch(discussionOlderMissCleared(this.props.scope))
      this.handleSharedContent()
    })
    this.navBlurListener = this.props.navigation.addListener('blur', () => {
      this.setState({ isScreenFocused: false, isSubmenuVisible: false })
    })
    this.setFocusOnStart()
    if (this.props.postId || this.props.showBoard || this.props.showRights || this.props.showStats) {
      void this.consumeOpeningLastRead()
    }
    if (this.props.postId && this.props.postId > 0 && this.props.showReplies) {
      this.fetchReplies(this.props.id, this.props.postId)
    } else if (this.props.postId && this.props.postId > 0) {
      this.jumpToPost(this.props.id, this.props.postId)
    } else if (this.props.showBoard) {
      this.setBoardVisible(true)
      this.fetchDiscussionBoard()
    } else if (this.props.showRights) {
      this.fetchDiscussionTitle()
    } else if (this.props.showStats) {
      this.fetchDiscussionBoard()
    } else {
      this.loadInitialDiscussion()
        .then(async () => {
          if (!this.props.readPage()) return
          if (this.props.showHeader) {
            this.setHeaderVisible(true)
          }
          if (this.props.jumpToLastSeen && !this._skipJumpToLastSeen) {
            this.jumpToLastSeen()
          }
        })
        .catch(e => console.warn(e))
    }
    this.handleSharedContent()
  }

  componentDidUpdate() {
    this.handleSharedContent()
  }

  handleSharedContent() {
    if (!this.props.shareId || !this.refMsgBoxDialog || !this.props.navigation.isFocused()) return
    const share = this.props.takeShare()
    if (!share) return
    this.refMsgBoxDialog.openSharedContent(share)
  }

  markDiscussionVisited() {
    if (this.props.readPage()) this.props.dispatch(discussionVisited(Date.now()))
  }

  componentWillUnmount() {
    this.markDiscussionVisited()
    this.props.dispatch(discussionPageClosed(this.props.scope))
    this.props.dispatch(eventDetailClosed({ key: String(this.props.id), scope: this.props.scope }))
    if (this._postHeightTimer) {
      clearTimeout(this._postHeightTimer)
    }
    if (this._postHeightFlushTimer) {
      clearTimeout(this._postHeightFlushTimer)
    }
    this.clearPendingScroll()
    if (this.navFocusListener) {
      this.navFocusListener()
    }
    if (this.navBlurListener) {
      this.navBlurListener()
    }
  }

  setFocusOnStart() {
    const isFocused = this.props.navigation.isFocused()
    this.setState({ isSubmenuVisible: isFocused })
  }

  imageDownloadMaxKb() {
    return this.props.config.imageDownloadMaxKb
  }

  discussionCacheOn() {
    return this.props.config.isDiscussionCacheEnabled !== false
  }

  markdownEnabled() {
    return this.props.config.isPostMarkdownEnabled !== false
  }

  hasListHeader() {
    return !this.props.showReplies && !this.state.isHeaderVisible && !this.state.isBoardVisible
  }

  listHeaderHeight() {
    return this.hasListHeader() ? this._listHeaderHeight : 0
  }

  activeListPosts() {
    return this.state.isHeaderVisible ? this.header : this.posts
  }

  startRequest(event?: FetchProgressEvent, reset = false): DiscussionRequest | null {
    const page = this.props.readPage()
    if (!page || (page.requestId && !reset)) return null
    const request = { scope: this.props.scope, id: nanoid() }
    this.props.dispatch(discussionLoadStarted({ ...request, event, reset }))
    if (reset) {
      this._clubStartPost = null
      this._pendingDiscussion = null
    }
    return request
  }

  isCurrentRequest(request: DiscussionRequest) {
    return this.props.readPage()?.requestId === request.id
  }

  finishRequest(request: DiscussionRequest) {
    this.props.dispatch(discussionLoadFinished(request))
  }

  get posts() {
    return this.props.readPage()?.posts ?? emptyDiscussionPage.posts
  }

  get header() {
    return this.props.readPage()?.header ?? emptyDiscussionPage.header
  }

  publishPosts(posts: any[], header?: any[], requestId?: string) {
    this.props.dispatch(discussionContentPublished({ scope: this.props.scope, posts, header, requestId }))
  }

  persistPostLayouts(posts: any[]) {
    const discussionId = this.state.discussionId || this.props.id
    if (!this.discussionCacheOn() || !discussionId || !posts.length || !this.props.readPage()) return
    const generation = settingsGeneration()
    runSettingsOperation(async () => {
      if (generation !== settingsGeneration()) return
      await updateDiscussionCache(current => {
        const entry = findCachedDiscussion(current, discussionId)
        if (!entry) return current
        const updated = syncCachedPosts(entry, posts)
        return updated === entry ? current : putCachedDiscussion(current, updated)
      })
    }).catch(e => console.warn(e))
  }

  async reloadDiscussionLatest(andScrollToTop = false) {
    const count = await this.fetchDiscussion(this.state.discussionId ? this.state.discussionId : this.props.id)
    if (andScrollToTop && count >= 0 && this.props.readPage()) {
      this.scrollToTop(true)
    }
  }

  async consumeOpeningLastRead() {
    await this.props.dispatch(hydrateLocalLastRead())
    return this.props.readPage() ? this.props.dispatch(consumeLocalLastRead(this.props.id)) : null
  }

  async loadInitialDiscussion() {
    const localLastRead = await this.consumeOpeningLastRead()
    if (!this.props.readPage()) return
    if (this.props.jumpToLastSeen || localLastRead) {
      await this.loadDiscussionToLastSeen(localLastRead ?? this.props.lastSeenPostId)
      return
    }
    await this.reloadDiscussionLatest()
  }

  async loadDiscussionToLastSeen(knownLastSeenPostId?: number) {
    const request = this.startRequest(undefined, true)
    if (!request) return
    const discussionId = this.props.id
    if (knownLastSeenPostId && Number(knownLastSeenPostId) > 0) {
      this._lastSeenPostId = Number(knownLastSeenPostId)
      this._sessionInitialLastSeenPostId = Number(knownLastSeenPostId)
    }
    this.props.nyx?.holdErrors()
    this.setState({ lastSeenPostId: knownLastSeenPostId })
    try {
      let lastSeenPostId = knownLastSeenPostId ?? this._lastSeenPostId
      if (!lastSeenPostId) {
        await this.fetchDiscussion(discussionId, true, { request })
        if (!this.isCurrentRequest(request)) return
        lastSeenPostId = this._lastSeenPostId
        if (!lastSeenPostId) {
          this.commitDeferredDiscussion(request, false)
          return
        }
      }
      if (!this._sessionInitialLastSeenPostId && lastSeenPostId && Number(lastSeenPostId) > 0) {
        this._sessionInitialLastSeenPostId = Number(lastSeenPostId)
      }
      let olderLoaded = 0
      try {
        olderLoaded = await this.fetchDiscussion(`${discussionId}?order=older_than&from_id=${Number(lastSeenPostId) + 1}`, true, {
          request,
        })
      } catch (e) {
        olderLoaded = -1
      }
      if (!this.isCurrentRequest(request)) return
      if (olderLoaded <= 0 && !this._pendingDiscussion) {
        try {
          await this.fetchDiscussion(discussionId, true, { request })
        } catch (e) {
          // fallback failed
        }
      }
      try {
        await this.fetchDiscussion(`${discussionId}?order=newer_than&from_id=${lastSeenPostId}`, false, {
          request,
        })
      } catch (e) {
        // newer_than may fail offline or when empty, older posts are already loaded
      }
      if (!this.isCurrentRequest(request)) return
      if (!this._pendingDiscussion && this.posts.length === 0) {
        try {
          await this.fetchDiscussion(discussionId, true, { request })
        } catch (e) {
          // fallback failed
        }
      }
      if (this.isCurrentRequest(request)) this.commitDeferredDiscussion(request, true)
    } finally {
      this.finishRequest(request)
      this.props.nyx?.releaseErrors(false)
    }
  }

  commitDeferredDiscussion(request: DiscussionRequest, aroundLastSeen: boolean) {
    const pending = this._pendingDiscussion
    if (!pending) {
      return
    }
    this._pendingDiscussion = null
    const posts = withDiscussionUnreadFlags(pending.posts, this._sessionInitialLastSeenPostId ?? 0)
    const firstUnreadIndex = aroundLastSeen ? getOldestUnreadIndex(posts, this._lastSeenPostId) : 0
    if (aroundLastSeen) {
      this._skipJumpToLastSeen = true
    }
    this.clearPendingScroll()
    const initialTarget = aroundLastSeen && firstUnreadIndex > 0 ? posts[firstUnreadIndex] : null
    if (initialTarget?.id != null) {
      this.armPendingScroll(initialTarget.id, discussionPostOffset(posts, initialTarget.id, this.listHeaderHeight()), 60)
    }
    this.setState({
      title: pending.title,
      isBooked: pending.isBooked,
      lastSeenPostId: this._lastSeenPostId,
      advertisementOP: pending.advertisementOP ?? this.state.advertisementOP,
      hasBoard: pending.hasBoard,
      hasHeader: pending.hasHeader,
      isListing: this.state.isListing || pending.isListing || isListingDiscussion(pending.title, posts),
      initialScrollIndex: aroundLastSeen ? firstUnreadIndex : undefined,
      listEpoch: aroundLastSeen ? (this.state.listEpoch || 0) + 1 : this.state.listEpoch,
    })
    this.publishPosts(posts, pending.header, request.id)
    this.onDiscussionFetched(pending.title, pending.uploadedFiles)
  }

  async loadDiscussionTop() {
    const discussionId = this.state.discussionId ? this.state.discussionId : this.props.id
    const posts = this.posts
    const topPostId = posts.length > 0 && posts[0].id
    if (!topPostId) {
      return
    }
    const generation = this.props.readPage()?.generation
    const beforeIds = posts.map(post => post.id)
    const queryString = `${discussionId}?order=newer_than&from_id=${topPostId}`
    const addedLen = await this.fetchDiscussion(queryString).catch(() => -1)
    if (!(addedLen > 0) || this.props.readPage()?.generation !== generation) {
      return
    }
    const nextPosts = this.posts
    const index = newerPageScrollIndex(nextPosts, beforeIds)
    if (index == null) {
      return
    }
    const target = nextPosts[index]
    if (target?.id != null) {
      this.scrollToPostById(target.id)
    } else {
      this.scrollToIndexAt(index)
    }
  }

  async loadDiscussionBottom() {
    const page = this.props.readPage()
    if (
      !page ||
      page.olderMiss ||
      page.olderEnd.reached ||
      page.olderEnd.attempts >= OLDER_END_FETCH_LIMIT ||
      page.requestId ||
      this.state.isHeaderVisible ||
      this.state.isBoardVisible
    ) {
      return
    }
    const posts = (this.posts).filter(post => !post?.isClubStart)
    if (posts.length < 20) return
    const bottomPostId = posts[posts.length - 1]?.id
    if (!bottomPostId) return
    const discussionId = this.state.discussionId || this.props.id
    const query = `${discussionId}?order=older_than&from_id=${bottomPostId}`
    const count = await this.fetchDiscussion(query).catch(() => -1)
    const current = this.props.readPage()
    if (!current || current.generation !== page.generation) return
    this.props.dispatch(discussionOlderPageRecorded({ scope: this.props.scope, generation: page.generation, count }))
    if (!current.olderEnd.reached && this.props.readPage()?.olderEnd.reached) {
      await this.showClubStart(page.generation)
    }
  }

  async showClubStart(generation: number) {
    if (generation !== this.props.readPage()?.generation || this.posts.some(post => post?.isClubStart)) {
      return
    }
    const marker = {
      id: CLUB_START_POST_ID,
      uuid: 'club-start',
      isClubStart: true,
      username: '',
      content: t('discussionStart'),
      post_type: 'text',
      new: false,
    }
    const fontSize = this.props.theme.metrics.fontSizes.p
    const prepared = await preparePosts([marker], [], true, fontSize, this.imageDownloadMaxKb())
    if (generation !== this.props.readPage()?.generation || this.posts.some(post => post?.isClubStart)) {
      return
    }
    const start = prepared?.[0]
    if (!start?.parsed) {
      return
    }
    this._clubStartPost = start
    const base = (this.posts).filter(post => !post?.isClubStart)
    this.publishPosts(assignPostOffsets(copyDiscussionPosts([...base, start])))
  }

  async jumpToPost(discussionId, postId) {
    let postIndex = this.getPostIndexById(this.state.lastSeenPostId)
    if (postIndex === undefined) {
      if (this.state.discussionId !== discussionId) {
        this.setState({ discussionId })
      }
      const queryString = `${discussionId}?order=older_than&from_id=${Number(postId) + 1}`
      await this.fetchDiscussion(queryString)
      await wait(200)
      postIndex = this.getPostIndexById(postId)
    }
    this.scrollToPost(postIndex)
  }

  async jumpToLastSeen() {
    await wait(50)
    const lastSeenPostId = this._lastSeenPostId ?? this.state.lastSeenPostId
    const posts = this.posts
    const unreadIndex = getOldestUnreadIndex(posts, lastSeenPostId)
    if (unreadIndex > 0 && posts[unreadIndex]?.id != null) {
      this.scrollToPostById(posts[unreadIndex].id)
    } else {
      this.scrollToPost(unreadIndex + 1, false)
    }
  }

  trackLoad = (request: DiscussionRequest) => (event: FetchProgressEvent) => {
    this.props.dispatch(discussionLoadProgressed({ ...request, event }))
  }

  async fetchDiscussion(idOrQueryString, clearPosts = false, opts: { request?: DiscussionRequest } = {}) {
    const { filterText, filterRating, filterUser } = this.state
    const event = { id: 'request', label: t('load.discussion'), done: 0, total: 1 }
    const request = opts.request || this.startRequest(event, clearPosts)
    if (!request || !this.isCurrentRequest(request)) return -1
    const progress = this.trackLoad(request)
    if (opts.request) progress(event)
    const eventKey = String(this.props.id)
    const eventRead = this.props.dispatch(beginEventDetailRead(eventKey))
    const generation = settingsGeneration()
    let servedFromCache = false
    this.props.nyx?.holdErrors()
    try {
      if (filterUser?.length) {
        idOrQueryString = `${idOrQueryString}${`${idOrQueryString}`.includes('?') ? '&' : '?'}user=${filterUser}`
      }
      if (filterText?.length) {
        idOrQueryString = `${idOrQueryString}${`${idOrQueryString}`.includes('?') ? '&' : '?'}text=${filterText}`
      }
      if (filterRating !== 0) {
        idOrQueryString = `${idOrQueryString}${`${idOrQueryString}`.includes('?') ? '&' : '?'}rating=${filterRating}`
      }
      const { discussionId, pageKey, cacheEntry, response: res, fromCache } = await loadDiscussionPage(
        idOrQueryString,
        () => this.props.nyx?.api.getDiscussion(idOrQueryString),
        this.discussionCacheOn(),
      )
      servedFromCache = fromCache
      if (!this.isCurrentRequest(request)) return -1
      if (!fromCache && res && !res.error) this.props.dispatch(discussionOlderMissCleared(request.scope))
      const requestBytes = !fromCache && res?.posts ? JSON.stringify(res).length : 0
      progress({ ...event, done: 1, networkBytes: requestBytes })
      if (res?.discussion_common) {
        this._agentPolicy = {
          rule: parseAgentRule(agentRuleSource(res.discussion_common.discussion_specific_data?.header)),
          rights: viewerRightsFromDiscussion(res.discussion_common, signedInUsername(this.props.nyx)),
        }
      }
      if (res?.discussion_common && !res.error && discussionId === eventKey) {
        const detail = toEventDetail(res.discussion_common)
        if (detail) this.props.dispatch(eventDetailReceived({ ...eventRead, detail, fromCache }))
      }
      if (!res?.posts?.length) {
        return res && !res.error ? 0 : -1
      }
      const advertisementOP = this.getAdvertisementOP(
        res?.discussion_common?.advertisement_specific_data?.advertisement,
        res?.discussion_common?.advertisement_specific_data?.attachments,
      )
      const matchingPosts =
        this.props.blockedUsers.length > 0
          ? filterPostsByContent(filterPostsByAuthor(res.posts, this.props.blockedUsers), this.props.filters)
          : filterPostsByContent(res.posts, this.props.filters)
      if (
        this.props.jumpToLastSeen &&
        !this._sessionInitialLastSeenPostId &&
        res?.discussion_common?.bookmark?.last_seen_post_id
      ) {
        const bLastSeen = Number(res.discussion_common.bookmark.last_seen_post_id)
        if (bLastSeen > 0) {
          this._sessionInitialLastSeenPostId = bLastSeen
        }
      }
      const filteredPosts = copyDiscussionPosts(matchingPosts)
      applyUnreadFlags(filteredPosts, this._sessionInitialLastSeenPostId)
      const themeBaseFontSize = this.props.theme.metrics.fontSizes.p
      const nextPosts = await preparePosts(
        filteredPosts,
        clearPosts ? [] : copyDiscussionPosts((this._pendingDiscussion?.posts ?? this.posts).filter(post => !post?.isClubStart)),
        true,
        themeBaseFontSize,
        this.imageDownloadMaxKb(),
        progress,
        cacheEntry,
        undefined,
        undefined,
        this.markdownEnabled(),
      )
      if (!this.isCurrentRequest(request)) return -1
      applyUnreadFlags(nextPosts, this._sessionInitialLastSeenPostId)
      const disc = res?.discussion_common?.discussion
      const title = disc?.name_static
        ? `${disc.name_static}${disc.name_dynamic ? ' ' + disc.name_dynamic : ''}`
        : this.state.title || String(this.state.discussionId || this.props.id || '')
      if (!isDiscussionPermitted(title, this.props.filters)) {
        alert('Blocked content')
        this.props.navigation.goBack()
        return -1
      }
      let header = res?.discussion_common?.discussion_specific_data?.header
      if (header && header.length > 0) {
        const previousHeader = this._pendingDiscussion?.header || this.header || []
        header = await preparePosts(
          copyDiscussionPosts(header),
          copyDiscussionPosts(previousHeader),
          true,
          themeBaseFontSize,
          this.imageDownloadMaxKb(),
          step => progress({ ...step, id: `header:${step.id}`, label: step.label || `${t(`load.${step.id}`)} · ${t('load.header')}` }),
          cacheEntry,
          undefined,
          undefined,
          this.markdownEnabled(),
        )
      }
      if (!this.isCurrentRequest(request)) return -1
      const postsForList =
        !clearPosts && this.props.readPage()?.olderEnd.reached && this._clubStartPost
          ? assignPostOffsets([...nextPosts.filter(post => !post?.isClubStart), ...copyDiscussionPosts([this._clubStartPost])])
          : nextPosts
      this._lastSeenPostId =
        this._sessionInitialLastSeenPostId ??
        this.props.lastSeenPostId ??
        res?.discussion_common?.bookmark?.last_seen_post_id ??
        this._lastSeenPostId
      const uploadedFiles = res?.discussion_common?.waiting_files || []
      const isBooked = res?.discussion_common?.bookmark?.bookmark
      const nextState = {
        title,
        isBooked,
        lastSeenPostId: this._lastSeenPostId,
        advertisementOP: fromCache ? advertisementOP || this.state.advertisementOP : advertisementOP,
        hasBoard: res?.discussion_common?.discussion?.has_home,
        hasHeader: res?.discussion_common?.discussion?.has_header,
        isListing: this.state.isListing || this._pendingDiscussion?.isListing || isListingDiscussion(title, res.posts),
      }
      if (opts.request) {
        this._pendingDiscussion = { ...nextState, uploadedFiles, posts: postsForList, header: header ?? [] }
      } else {
        this.publishPosts(postsForList, header ?? [], request.id)
        this.setState(nextState)
        this.onDiscussionFetched(title, uploadedFiles)
      }
      const hadMissingCachedLayouts =
        fromCache &&
        !!cacheEntry &&
        [...(filteredPosts || []), ...(res?.discussion_common?.discussion_specific_data?.header || [])].some(
          post => post?.id != null && !((cacheEntry.posts?.[String(post.id)]?.height ?? 0) > 0),
        )
      if (this.discussionCacheOn() && (!fromCache || hadMissingCachedLayouts)) {
        const pageIds = new Set((filteredPosts || []).map(post => String(post.id)))
        const changes = this.props.readPage()?.changesDuringLoad || []
        const pagePosts = applyDiscussionPostChanges(nextPosts.filter(post => pageIds.has(String(post.id))), changes)
        const cacheHeader = header ? applyDiscussionPostChanges(header, changes) : undefined
        writeDiscussionPage(generation, discussionId, pageKey, res, pagePosts, cacheHeader, this.props.config.discussionCacheLimit)
          .catch(e => console.warn(e))
      }
      return res?.posts?.length || 0
    } catch (e) {
      if (!this.isCurrentRequest(request)) return -1
      console.warn(e)
      throw e
    } finally {
      if (!opts.request) this.finishRequest(request)
      this.props.nyx?.releaseErrors(servedFromCache)
    }
  }

  async fetchDiscussionTitle() {
    const request = this.startRequest()
    if (!request) return
    try {
      const res = await this.props.nyx?.api.getDiscussion(this.props.id)
      if (!this.isCurrentRequest(request)) return
      const discussion = res?.discussion_common?.discussion
      if (!discussion?.name_static) return
      const title = `${discussion.name_static}${discussion.name_dynamic ? ' ' + discussion.name_dynamic : ''}`
      this.setState({ title })
      this.onDiscussionFetched(title)
    } catch (e) {
      if (this.isCurrentRequest(request)) console.warn(e)
    } finally {
      this.finishRequest(request)
    }
  }

  async fetchDiscussionBoard() {
    const event = { id: 'request', label: t('load.board'), done: 0, total: 1 }
    const request = this.startRequest(event)
    if (!request) return
    const progress = this.trackLoad(request)
    const generation = settingsGeneration()
    const discussionId = this.props.id
    const cacheOn = this.discussionCacheOn()
    const cacheEntryPromise = readDiscussionPageCache(discussionId, cacheOn)
    this.props.nyx?.holdErrors()
    let servedFromCache = false
    let visible = this.state.isBoardVisible ? this.posts || [] : []
    try {
      const cacheEntry = await cacheEntryPromise
      if (!this.isCurrentRequest(request)) return
      const cachedPosts = exactCachedPosts(cacheEntry, 'board')
      if (!visible.length && cachedPosts.length) {
        const themeBaseFontSize = this.props.theme.metrics.fontSizes.p
        visible = await preparePosts(
          copyDiscussionPosts(cachedPosts),
          [],
          true,
          themeBaseFontSize,
          this.imageDownloadMaxKb(),
          progress,
          cacheEntry,
          undefined,
          undefined,
          this.markdownEnabled(),
        )
        if (!this.isCurrentRequest(request)) return
        servedFromCache = true
        this.publishPosts(visible, undefined, request.id)
      }
      const res = await this.props.nyx?.api.getDiscussionBoard(discussionId)
      if (!this.isCurrentRequest(request)) return
      progress({ ...event, done: 1 })
      if (!res || res?.error || !res.items || !res.discussion_common) {
        servedFromCache = servedFromCache || visible.length > 0
        console.warn(res)
        return
      }
      const themeBaseFontSize = this.props.theme.metrics.fontSizes.p
      const board = await preparePosts(
        copyDiscussionPosts(res.items),
        copyDiscussionPosts(visible),
        true,
        themeBaseFontSize,
        this.imageDownloadMaxKb(),
        progress,
        cacheEntry,
        undefined,
        undefined,
        this.markdownEnabled(),
      )
      if (!this.isCurrentRequest(request)) return
      const title = `${res.discussion_common.discussion.name_static}${
        res.discussion_common.discussion.name_dynamic ? ' ' + res.discussion_common.discussion.name_dynamic : ''
      }`
      const isBooked = res?.discussion_common?.bookmark?.bookmark
      this.publishPosts(board, undefined, request.id)
      servedFromCache = false
      this.setState({
        title,
        isBooked,
        isListing: this.state.isListing || isListingDiscussion(title, res.items),
      })
      this.onDiscussionFetched(title)
      if (this.discussionCacheOn()) {
        writeDiscussionPage(generation, discussionId, 'board', res, this.posts, undefined, this.props.config.discussionCacheLimit)
          .catch(e => console.warn(e))
      }
    } catch (e) {
      console.warn(e)
      servedFromCache = servedFromCache || visible.length > 0
    } finally {
      this.finishRequest(request)
      this.props.nyx?.releaseErrors(servedFromCache)
    }
  }

  getAdvertisementOP(ad, images) {
    if (!ad) {
      return null
    }
    return {
      action: ad.ad_type === 'offer' ? 'Nabízím' : 'Sháním',
      summary: ad.summary,
      shipping: ad.shipping,
      images: images.map(img => ({ url: `https://nyx.cz${img.url}` })),
      location: ad.location,
      price: `${ad.price}${ad.currency}`,
      updated: formatDate(ad.refreshed_at),
    }
  }

  setFilters({ user, text, rating }) {
    this.setState({ filterUser: user, filterText: text, filterRating: rating }, () => {
      this.fetchDiscussion(this.state.discussionId || this.props.id, true).catch(error => console.warn(error))
    })
  }

  getStoredPostById(postId) {
    return this.posts.find(post => String(post.id) === String(postId))
  }

  handleListHeaderLayout = event => {
    const height = event?.nativeEvent?.layout?.height
    if (!Number.isFinite(height) || height < 0 || Math.abs(height - this._listHeaderHeight) <= 1) {
      return
    }
    this._listHeaderHeight = height
    this.realignPendingScroll()
  }

  onPostHeight(postId: number | string, height: number) {
    if (!Number.isFinite(height) || height <= 0) return
    this._pendingPostHeights.set(String(postId), height)
    if (this._postHeightFlushTimer) return
    this._postHeightFlushTimer = setTimeout(() => {
      this._postHeightFlushTimer = null
      this.flushPendingPostHeights()
    }, 16)
  }

  flushPendingPostHeights() {
    if (this._postHeightFlushTimer) {
      clearTimeout(this._postHeightFlushTimer)
      this._postHeightFlushTimer = null
    }
    if (!this._pendingPostHeights.size || !this.props.readPage()) return
    const batch = new Map(this._pendingPostHeights)
    this._pendingPostHeights.clear()
    const previousPosts = this.posts
    const previousHeader = this.header
    const posts = applyMeasuredPostHeights(previousPosts, batch)
    const header = applyMeasuredPostHeights(previousHeader, batch)
    if (posts === previousPosts && header === previousHeader) return
    this.publishPosts(posts, header)
    this.realignPendingScroll()
    if (this._postHeightTimer) return
    this._postHeightTimer = setTimeout(() => {
      this._postHeightTimer = null
      this.persistPostLayouts([...this.posts, ...this.header])
    }, 50)
  }

  clearPendingScroll = () => {
    this._pendingScrollPostId = null
    this._pendingScrollAppliedOffset = null
    this._pendingScrollDeadline = 0
    if (this._pendingScrollTimer) {
      clearTimeout(this._pendingScrollTimer)
      this._pendingScrollTimer = null
    }
    if (this._pendingScrollClearTimer) {
      clearTimeout(this._pendingScrollClearTimer)
      this._pendingScrollClearTimer = null
    }
  }

  schedulePendingScrollClear() {
    if (this._pendingScrollClearTimer) {
      clearTimeout(this._pendingScrollClearTimer)
    }
    const remaining = Math.max(0, this._pendingScrollDeadline - Date.now())
    this._pendingScrollClearTimer = setTimeout(() => {
      this.clearPendingScroll()
    }, Math.min(450, remaining))
  }

  applyScrollToPostById(postId: number | string) {
    this.flushPendingPostHeights()
    if (!this.refScroll) {
      return
    }
    try {
      const list = this.activeListPosts()
      const offset = discussionPostOffset(list, postId, this.listHeaderHeight())
      if (offset != null) {
        this._pendingScrollAppliedOffset = offset
        this.refScroll.scrollToOffset({ offset, animated: false })
        return
      }
      const postIndex = list.findIndex(item => String(item?.id) === String(postId))
      if (postIndex < 0) {
        return
      }
      this.refScroll.scrollToIndex({ index: postIndex, viewPosition: 0, animated: false })
    } catch (e) {
      console.warn(e)
    }
  }

  realignPendingScroll() {
    if (this._pendingScrollPostId == null || !this.refScroll) {
      return
    }
    if (Date.now() > this._pendingScrollDeadline) {
      this.clearPendingScroll()
      return
    }
    const offset = discussionPostOffset(this.activeListPosts(), this._pendingScrollPostId, this.listHeaderHeight())
    if (offset == null) {
      return
    }
    if (this._pendingScrollAppliedOffset != null && Math.abs(offset - this._pendingScrollAppliedOffset) <= 2) {
      return
    }
    this._pendingScrollAppliedOffset = offset
    try {
      this.refScroll.scrollToOffset({ offset, animated: false })
    } catch (e) {
      console.warn(e)
    }
    this.schedulePendingScrollClear()
  }

  getPostIndexById(postId) {
    const posts = this.posts
    let index = 0
    for (const p of posts) {
      if (p.id == postId) {
        return index
      }
      index++
    }
  }

  scrollToIndexAt(index, animated = false) {
    if (index == null || index < 0 || !this.refScroll) {
      return
    }
    setTimeout(() => {
      this.refScroll?.scrollToIndex({ index, viewPosition: 0, animated })
    }, 20)
  }

  scrollToPost(postIndex, animated = false) {
    try {
      if (postIndex > 1) {
        setTimeout(() => {
          this.refScroll?.scrollToIndex({ index: postIndex - 1, viewPosition: 0, animated })
        }, 20)
      }
    } catch (e) {
      console.warn(e)
    }
  }

  armPendingScroll(postId: number | string, appliedOffset: number | null = null, verifyAfterMs = 50) {
    this.clearPendingScroll()
    this._pendingScrollPostId = postId
    this._pendingScrollAppliedOffset = appliedOffset
    this._pendingScrollDeadline = Date.now() + 1500
    if (verifyAfterMs > 0) {
      this._pendingScrollTimer = setTimeout(() => {
        this._pendingScrollTimer = null
        if (this._pendingScrollPostId !== postId) {
          return
        }
        this.applyScrollToPostById(postId)
        if (this._pendingScrollPostId === postId) {
          this.schedulePendingScrollClear()
        }
      }, verifyAfterMs)
    } else {
      this.schedulePendingScrollClear()
    }
  }

  scrollToPostById(postId) {
    this.flushPendingPostHeights()
    if (!this.refScroll) {
      return
    }
    this.armPendingScroll(postId, null, 50)
  }

  scrollToTop(animated = false) {
    this.refScroll?.scrollToOffset({
      offset: 0,
      animated,
    })
  }

  onScrollToIndexFailed(error) {
    const offset = error.averageItemLength * error.highestMeasuredFrameIndex
    this.refScroll.scrollToOffset({ offset, animated: false })
    setTimeout(() => this.refScroll?.scrollToIndex({ index: error.index, animated: false }), 200)
  }

  showPost(discussionId, postId) {
    this.props.navigation.push('discussion', { discussionId, postId })
  }

  showImages(image, imageList?) {
    const sourceList = imageList?.length > 0 ? imageList : galleryImagesFromPosts(this.activeListPosts())
    const { images, imgIndex } = toGalleryImages(image, sourceList)
    const { dispatch, navigation, scope } = this.props
    showGallery(dispatch, navigation, { images, imgIndex, source: { type: 'discussion', scope } }, image)
  }

  revealPostImage(image) {
    this._revealQueue = this._revealQueue.then(() => this.revealPostImageNow(image)).catch(e => console.warn(e))
    return this._revealQueue
  }

  flushImageReveals() {
    return this._revealQueue
  }

  revealLoadedPlaceholders() {
    const posts = this.posts
    let next = posts
    const revealedImages: any[] = []
    for (const post of posts) {
      for (const img of post.parsed?.images || []) {
        if (img?.src && img.skipDownload && !img.revealed && !img.cached && hasLoadedImageUrl(img.src)) {
          next = applyRevealedImageToPosts(next, img)
          revealedImages.push(img)
        }
      }
    }
    if (next.every((post, index) => post === posts[index])) {
      return
    }
    const fontSize = this.props.theme.metrics.fontSizes.p
    this.publishPosts(fontSize ? applyRevealedImageLayout(copyDiscussionPosts(next), fontSize) : next)
    revealedImages.forEach(img => this.revealPostImage(img))
  }

  async revealPostImageNow(image) {
    if (!this.props.readPage()) return
    const posts = this.posts
    const themeBaseFontSize = this.props.theme.metrics.fontSizes.p
    const immediate = applyRevealedImageToPosts(posts, image)
    if (immediate.some((post, index) => post !== posts[index])) {
      this.publishPosts(applyRevealedImageLayout(copyDiscussionPosts(immediate), themeBaseFontSize))
    }
    const base = this.posts
    const measured = await revealImageInPosts(copyDiscussionPosts(base), image, 0)
    if (!this.props.readPage() || !measured.length) return
    const sizedImage = measured.flatMap(post => post.parsed?.images || []).find(
      item => (image.id && item.id === image.id) || item.src === (image.src || image.url),
    )
    if (!sizedImage) return
    const next = applyRevealedImageToPosts(this.posts, image, sizedImage)
    if (next.some((post, index) => post !== this.posts[index])) {
      const laidOut = applyRevealedImageLayout(copyDiscussionPosts(next), themeBaseFontSize)
      this.publishPosts(laidOut)
    }
    this.persistPostLayouts(this.posts)
  }

  onPostDelete(postId: string | number) {
    this.props.dispatch(deleteDiscussionPost(this.props.scope, postId))
  }

  showMsgBox() {
    this.refMsgBoxDialog?.showDialog(true)
    this.setState({ isSubmenuVisible: false, isMsgBoxVisible: true })
  }

  onReply(discussionId, postId, username) {
    const msg = this.refMsgBoxDialog?.state?.message || ''
    this.refMsgBoxDialog?.addText(`${msg.length > 0 ? '\n' : ''}{reply ${username}|${postId}}: `)
    this.refMsgBoxDialog?.showDialog()
    this.setState({ isSubmenuVisible: false, isMsgBoxVisible: true })
  }

  patchPost(postId: string | number, patch: Record<string, unknown>) {
    if (postId == null || !this.props.readPage()) return
    this.props.dispatch(discussionPostChanged({ discussionId: String(this.props.id), postId, patch }))
  }

  reloadPostLocation(location?: string) {
    if (!this.props.readPage()) return
    if (location === 'home') void this.fetchDiscussionBoard()
    if (location === 'header') void this.reloadDiscussionLatest().catch(() => undefined)
  }

  onPostRated(updatedPost) {
    if (!updatedPost || updatedPost.error) return
    if (updatedPost.id == null || typeof updatedPost.rating !== 'number') {
      this.reloadPostLocation(updatedPost.location)
      return
    }
    this.patchPost(updatedPost.id, { my_rating: updatedPost.my_rating, rating: updatedPost.rating })
  }

  onDiceRollOrPollVote(updatedPost) {
    if (!updatedPost || updatedPost.error) return
    const { id, content_raw, location } = updatedPost
    if (id == null || !content_raw) {
      this.reloadPostLocation(location)
      return
    }
    this.patchPost(id, { content_raw })
  }

  onReminder(post) {
    this.patchPost(post.id, { reminder: !!post.reminder })
  }

  async onSetLastRead(post) {
    if (!post?.discussion_id || !post?.id) return
    if (!(await this.props.dispatch(hydrateLocalLastRead())) || !this.props.readPage()) return
    const posts = this.posts
    const unreadCount = posts.filter(item => !item.isClubStart && Number(item.id) > Number(post.id)).length
    const mark = this.props.dispatch(toggleLocalLastRead(post.discussion_id, post.id, unreadCount))
    if (mark === undefined) return

    const lastSeenPostId = mark?.postId ?? posts.find(item => !item.isClubStart)?.id
    if (lastSeenPostId) {
      this._lastSeenPostId = lastSeenPostId
      this._sessionInitialLastSeenPostId = lastSeenPostId
      this.publishPosts(withDiscussionUnreadFlags(posts, lastSeenPostId, true))
      this.setState({ lastSeenPostId })
    }
    this.markDiscussionVisited()
    const title = t(mark ? 'lastReadSet' : 'lastReadCleared')
    if (Platform.OS === 'android') {
      ToastAndroid.showWithGravity(title, ToastAndroid.SHORT, ToastAndroid.BOTTOM)
    } else {
      showNotificationBanner({ title })
    }
  }

  async bookmarkDiscussion(categoryId?) {
    const newIsBooked = !this.state.isBooked
    if (newIsBooked && categoryId === undefined) {
      if (!this.state.bookmarkCategories?.length) {
        const bookmarksRes = await this.props.nyx?.api.getBookmarks(false)
        const categories = bookmarksRes?.bookmarks?.filter(c => c.category?.id > -2).map(c => c.category) || []
        this.setState({ bookmarkCategories: categories })
      }
      this.setState({ isCategoryPickerVisible: true })
      return
    }
    const request = this.startRequest()
    this.setState({ isBooked: newIsBooked })
    try {
      await this.props.nyx?.api.bookmarkDiscussion(this.props.id, newIsBooked, categoryId)
      if (!this.props.readPage()) return
      this.markDiscussionVisited()
      this.setState({ isCategoryPickerVisible: false })
    } finally {
      if (request) this.finishRequest(request)
    }
  }

  setBoardVisible(isBoardVisible) {
    this.setState({ isBoardVisible })
    this.onDiscussionFetched(this.state.title)
  }

  showBoard() {
    this.props.navigation.push('discussion', { discussionId: this.props.id, showBoard: true })
  }

  setHeaderVisible(isHeaderVisible) {
    this.setState({ isHeaderVisible })
    this.onDiscussionFetched(this.state.title)
  }

  showHeader() {
    this.props.navigation.push('discussion', { discussionId: this.props.id, showHeader: true })
  }

  showStats() {
    this.props.navigation.push('discussion', { discussionId: this.props.id, showStats: true })
  }

  showRights() {
    this.props.navigation.push('discussion', { discussionId: this.props.id, showRights: true })
  }

  async fetchReplies(discussionId, postId) {
    const request = this.startRequest()
    if (!request) return
    try {
      const res = await this.props.nyx?.api.getDiscussion(`${discussionId}/id/${postId}/replies`) // todo replies endpoint for proper type check
      if (!this.isCurrentRequest(request)) return
      const replies = getDistinctPosts(Array.isArray(res) ? res : [], [])
      const posts = parsePostsContent(replies)
      this.publishPosts(posts, undefined, request.id)
    } catch (e) {
      if (this.isCurrentRequest(request)) console.warn(e)
    } finally {
      this.finishRequest(request)
    }
  }

  showReplies(discussionId, postId) {
    this.props.navigation.push('discussion', { discussionId, postId, showReplies: true })
  }

  onDiscussionFetched(title: string, uploadedFiles: any[] = []) {
    this.props.onDiscussionFetched({
      title: this.state.isBoardVisible
        ? `${t('board')} - ${title}`
        : this.state.isHeaderVisible
        ? `${t('header')} - ${title}`
        : this.props.showStats
        ? `${t('stats.title')} - ${title}`
        : this.props.showRights
        ? `${t('rights.title')} - ${title}`
        : title,
      uploadedFiles,
    })
  }

  getFabActions() {
    const { isBooked, hasBoard, isBoardVisible, hasHeader, isHeaderVisible } = this.state
    const { navigation } = this.props
    const actions: any[] = []

    actions.push({
      key: 'bookmark',
      icon: isBooked ? 'bookmark-remove' : 'bookmark',
      label: isBooked ? t('unbook') : t('book'),
      onPress: () => this.bookmarkDiscussion(),
    })

    if (isLlmAssistantAvailable({ ...this.props.config, ...getLlmCredentials() })) {
      actions.push({
        key: 'llm',
        icon: 'chip',
        label: t('llm.tabAssistant') || 'Asistent',
        onPress: () =>
          this.props.navigation.push('llm', {
            discussionId: this.state.discussionId ? this.state.discussionId : this.props.id,
            discussionTitle: this.state.title,
            posts: this.posts,
            agentRule: this._agentPolicy?.rule,
            viewerRights: this._agentPolicy?.rights,
          }),
      })
    }

    actions.push({
      key: 'rights',
      icon: 'account-key',
      label: `${t('show')} ${t('rights.title')}`,
      onPress: () => this.showRights(),
    })
    actions.push({
      key: 'stats',
      icon: 'view-list',
      label: `${t('show')} ${t('stats.title')}`,
      onPress: () => this.showStats(),
    })
    if (hasBoard) {
      actions.push({
        key: 'board',
        icon: 'home',
        label: `${isBoardVisible ? t('hide') : t('show')} ${t('board')}`,
        onPress: () => (isBoardVisible ? navigation.goBack() : this.showBoard()),
      })
    }
    if (hasHeader) {
      actions.push({
        key: 'header',
        icon: 'file-table-box',
        label: `${isHeaderVisible ? t('hide') : t('show')} ${t('header')}`,
        onPress: () => (isHeaderVisible ? navigation.goBack() : this.showHeader()),
      })
    }
    return actions
  }

  handleDiscussionDetailShow = (discussionId, postId) => this.showPost(discussionId, postId)
  handleImagesShow = (image, images) => this.showImages(image, images)
  handlePostDelete = postId => this.onPostDelete(postId)
  handleReply = (discussionId, postId, username) => this.onReply(discussionId, postId, username)
  handleRepliesShow = (discussionId, postId) => this.showReplies(discussionId, postId)
  handlePostRated = updatedPost => this.onPostRated(updatedPost)
  handleDiceRoll = updatedPost => this.onDiceRollOrPollVote(updatedPost)
  handlePollVote = updatedPost => this.onDiceRollOrPollVote(updatedPost)
  handleReminder = post => this.onReminder(post)
  handleSetLastRead = p => this.onSetLastRead(p)
  handlePostHeight = (postId, height) => this.onPostHeight(postId, height)

  renderItem = ({ item }) => (
    <PostComponent
      key={item.id}
      post={item}
      nyx={this.props.nyx!}
      isHeaderInteractive={!item.isClubStart}
      isReply={false}
      isUnread={!!item.new && !item.isClubStart}
      isLocalLastRead={this.props.localLastReadPostId === Number(item.id)}
      onDiscussionDetailShow={this.handleDiscussionDetailShow}
      onImage={this.handleImagesShow}
      onDelete={this.handlePostDelete}
      onReply={this.handleReply}
      onRepliesShow={this.handleRepliesShow}
      onPostRated={this.handlePostRated}
      onDiceRoll={this.handleDiceRoll}
      onPollVote={this.handlePollVote}
      onReminder={this.handleReminder}
      onSetLastRead={this.handleSetLastRead}
      onPostHeight={this.handlePostHeight}
    />
  )

  render() {
    if (this.props.showStats) {
      return <DiscussionStatsComponent id={this.props.id} />
    }
    if (this.props.showRights) {
      return <DiscussionRightsComponent id={this.props.id} />
    }
    const { theme } = this.props
    const { requestId, progress, posts, header } = this.props.page
    const isListing = this.state.isListing || isListingDiscussion(this.state.title, posts)
    const listData = this.state.isHeaderVisible ? header : posts
    const listEmpty = !listData.length
    const isFetching = requestId !== null
    const loadSteps = progress.steps
    const progressMode = resolveFetchProgressMode(this.props.config, listEmpty ? 'enter' : 'more')
    const showProgress = progressMode !== 'off' && isFetching
    const loadActive = showProgress && loadSteps.length > 0
    return (
      <View style={[listScreenStyles.fill, { backgroundColor: theme.colors.background }]}>
        <BookmarkCategoriesDialog
          isVisible={this.state.isCategoryPickerVisible}
          categories={this.state.bookmarkCategories || []}
          onCancel={() => this.setState({ isCategoryPickerVisible: false })}
          onCategoryId={id => this.bookmarkDiscussion(id)}
        />
        <FabComponent
          isVisible={Boolean(this.state.isSubmenuVisible && this.state.isScreenFocused && this.props.navigation.isFocused())}
          iconOpen={isListing ? 'arrow-left' : 'message'}
          paddingBottom={this.props.config.isBottomTabs ? 45 : 0}
          actions={this.getFabActions()}
          backgroundColor={theme.colors.primary}
          onPress={isOpen => {
            if (isOpen && !isListing) {
              this.showMsgBox()
            }
          }}
        />
        <DiscussionFilterBarComponent
          nyx={this.props.nyx!}
          discussionTitle={this.state.title}
          onFilter={({ user, text, rating }) => this.setFilters({ user, text, rating })}
          onBack={() => this.props.navigation.goBack()}
        />
        {this.state.advertisementOP && (
          <AdvertisementComponent
            action={this.state.advertisementOP.action}
            summary={this.state.advertisementOP.summary}
            shipping={this.state.advertisementOP.shipping}
            images={this.state.advertisementOP.images}
            location={this.state.advertisementOP.location}
            price={this.state.advertisementOP.price}
            updated={this.state.advertisementOP.updated}
            isActive={false}
            isDetail={true}
            onImage={img => this.showImages(img, this.state.advertisementOP.images)}
          />
        )}
        {loadActive && !listEmpty && (
          <View style={discussionViewStyles.belowHeader}>
            <FetchProgressComponent
              progress={progress}
              fill={false}
              detailed={progressMode === 'detailed'}
            />
          </View>
        )}
        <FlatList
          key={this.state.listEpoch || 'discussion'}
          ref={r => (this.refScroll = r)}
          data={listData}
          extraData={`${this.props.localLastReadPostId || ''}_${this.props.theme.dark ? '1' : '0'}`}
          nestedScrollEnabled={true}
          removeClippedSubviews={Platform.OS === 'android'}
          windowSize={7}
          maxToRenderPerBatch={10}
          updateCellsBatchingPeriod={50}
          initialScrollIndex={listEmpty ? undefined : this.state.initialScrollIndex}
          keyExtractor={item => `${item.uuid || item.id}`}
          onScrollBeginDrag={this.clearPendingScroll}
          onEndReached={() => this.loadDiscussionBottom()}
          onEndReachedThreshold={0.01}
          refreshControl={
            <RefreshControl
              refreshing={isFetching && !showProgress}
              onRefresh={() => this.loadDiscussionTop()}
              colors={[theme.colors.primary, theme.colors.secondary, theme.colors.tertiary]}
              enabled={!isFetching && !loadActive}
              progressViewOffset={Platform.OS === 'android' ? 10 : 0}
            />
          }
          style={[
            listScreenStyles.fill,
            loadActive && !listEmpty ? discussionViewStyles.belowProgress : discussionViewStyles.belowHeader,
            { backgroundColor: theme.colors.background },
          ]}
          contentContainerStyle={{
            flexGrow: listEmpty ? 1 : undefined,
            paddingBottom: Math.max(this.props.bottomInset || 0, androidStackBottomInset) + 16,
          }}
          ListEmptyComponent={
            showProgress ? (
              <FetchProgressComponent
                progress={progress}
                fill
                detailed={progressMode === 'detailed'}
              />
            ) : null
          }
          ListHeaderComponent={
            this.hasListHeader() ? (
              <View onLayout={this.handleListHeaderLayout}>
                <DiscussionEventDetail
                  discussionId={String(this.props.id)}
                  onImage={(image, images) => this.showImages(image, images)}
                  onOpenDiscussion={(discussionId, postId) => this.showPost(discussionId, postId)}
                />
              </View>
            ) : null
          }
          ListFooterComponent={() =>
            isFetching && !listEmpty && !showProgress ? (
              <ActivityIndicator size="large" color={theme.colors.primary} />
            ) : null
          }
          getItemLayout={(data, index) => discussionItemLayout(data, index, this.listHeaderHeight())}
          initialNumToRender={30}
          onScrollToIndexFailed={error => this.onScrollToIndexFailed(error)}
          renderItem={this.renderItem}
        />
        {/*(todo avoid Portal if possible, esp. with TextInput child)*/}
        {/*<Portal>*/}
        <MessageBoxDialog
          dispatch={this.props.dispatch}
          ref={r => { this.refMsgBoxDialog = r }}
          nyx={this.props.nyx!}
          params={{ discussionId: this.props.id }}
          isVisible={false}
          onDismiss={() => this.setState({ isSubmenuVisible: true, isMsgBoxVisible: false })}
          onSend={keepOpen => {
            if (!keepOpen) this.setState({ isSubmenuVisible: true, isMsgBoxVisible: false })
            void this.reloadDiscussionLatest(!keepOpen).catch(() => undefined)
          }}
        />
        {/*</Portal>*/}
      </View>
    )
  }
}
