import { nanoid } from '@reduxjs/toolkit'
import { loadDiscussionPage, readDiscussionPageCache, writeDiscussionPage } from '../discussions/discussionPageCache'
import { copyDiscussionPosts, withDiscussionUnreadFlags } from '../discussions/discussionPostLayout'
import { runSettingsOperation, settingsGeneration } from '../settings/persistence'
import {
  discussionContentPublished, discussionLoadFinished, discussionLoadProgressed, discussionLoadStarted, discussionOlderMissCleared,
  discussionOlderPageRecorded, discussionPageClosed, discussionPageOpened, type DiscussionRequest,
  emptyDiscussionPage,
} from '../store/discussionPages'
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
  EventDetailComponent,
  FabComponent,
  FetchProgressComponent,
  MessageBoxDialog,
  PostComponent,
  androidStackBottomInset,
} from '../component'
import {
  applyRevealedImageLayout,
  applyRevealedImageToPosts,
  applyUnreadFlags,
  assignPostOffsets,
  CLUB_START_POST_ID,
  eventDetailContentKey,
  exactCachedPosts,
  findCachedDiscussion,
  forgetCachedPost,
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
  applyMyAttendance,
  EventDetailData,
  isDiscussionPermitted,
  isLlmAssistantAvailable,
  isListingDiscussion,
  MyAttendance,
  MainContext,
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
  consumeLocalLastRead,
  hydrateLocalLastRead,
  isLocalLastReadEnabled,
  showNotificationBanner,
  toggleLocalLastRead,
  Theme,
  toEventDetail,
  wait,
} from '../lib'

type DiscussionPage = typeof emptyDiscussionPage

type Props = {
  scope: string
  page: DiscussionPage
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
  onImages: Function
  // onHeaderSwipe: Function,
}
type State = {
  title: string
  discussionId?: string | number
  advertisementOP: any
  eventDetail: EventDetailData | null
  board: any[]
  bookmarkCategories: any[]
  lastSeenPostId?: number
  localLastReadPostId?: number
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
  isAttendanceSaving: boolean
  listEpoch: number
  initialScrollIndex?: number
  theme?: Theme
}
// todo refactor
export class DiscussionView extends Component<Props> {
  static contextType = MainContext
  state: Readonly<State>
  config: any
  nyx?: Nyx
  filters: any[] = []
  blockedUsers: any[] = []
  _attendanceSaving = false
  _attendanceDone: Promise<void> = Promise.resolve()
  _eventDetailEpoch = 0
  _freshEventDetail: EventDetailData | null = null
  _lastSeenPostId?: number
  _sessionInitialLastSeenPostId?: number
  _pendingDiscussion: any = null
  _skipJumpToLastSeen = false
  _clubStartPost: any = null
  _agentPolicy?: { rule: ReturnType<typeof parseAgentRule>; rights: ReturnType<typeof viewerRightsFromDiscussion> }
  _postHeightTimer: ReturnType<typeof setTimeout> | null = null
  _revealQueue: Promise<void> = Promise.resolve()
  refScroll: any
  refMsgBoxDialog: any
  navFocusListener?: Function
  navBlurListener?: Function
  constructor(props) {
    super(props)
    this.state = {
      title: '',
      discussionId: undefined,
      advertisementOP: null,
      eventDetail: null,
      board: [],
      bookmarkCategories: [],
      lastSeenPostId: props.lastSeenPostId,
      localLastReadPostId: undefined,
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
      isAttendanceSaving: false,
      isScreenFocused: true,
      listEpoch: 0,
      initialScrollIndex: undefined,
      theme: undefined,
    }
    this._lastSeenPostId = props.lastSeenPostId ? Number(props.lastSeenPostId) : undefined
    this._sessionInitialLastSeenPostId =
      props.lastSeenPostId && Number(props.lastSeenPostId) > 0 ? Number(props.lastSeenPostId) : undefined
  }

  get mainContext() {
    return this.context as React.ContextType<typeof MainContext>
  }

  componentDidMount() {
    this.props.dispatch(discussionPageOpened(this.props.scope))
    this.markDiscussionVisited()
    this.config = this.mainContext.config
    this.nyx = this.mainContext.nyx
    this.filters = [...this.mainContext.filters]
    this.blockedUsers = [...this.mainContext.blockedUsers]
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
    this.setTheme()
    if (isLocalLastReadEnabled(this.mainContext?.config) && (this.props.postId || this.props.showBoard || this.props.showRights || this.props.showStats)) {
      consumeLocalLastRead(this.props.id)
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
    if (this.mainContext?.theme && this.mainContext.theme !== this.state.theme) {
      this.setTheme()
    }
    this.handleSharedContent()
  }

  handleSharedContent() {
    if (!this.props.shareId || !this.refMsgBoxDialog || !this.props.navigation.isFocused()) return
    const share = this.props.takeShare()
    if (!share) return
    this.refMsgBoxDialog.openSharedContent(share)
  }

  markDiscussionVisited() {
    if (this.mainContext?.refs) {
      this.mainContext.refs.lastDiscussionViewedAt = Date.now()
    }
  }

  componentWillUnmount() {
    this.props.dispatch(discussionPageClosed(this.props.scope))
    this.markDiscussionVisited()
    if (this._postHeightTimer) {
      clearTimeout(this._postHeightTimer)
    }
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

  setTheme() {
    this.setState({ theme: this.mainContext.theme })
  }

  imageDownloadMaxKb() {
    return this.mainContext?.config?.imageDownloadMaxKb ?? this.config?.imageDownloadMaxKb
  }

  discussionCacheOn() {
    return this.mainContext?.config?.isDiscussionCacheEnabled !== false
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

  async loadInitialDiscussion() {
    await hydrateLocalLastRead().catch(() => {})
    if (!this.props.readPage()) return
    const discussionId = this.state.discussionId ? this.state.discussionId : this.props.id
    const localLastRead = isLocalLastReadEnabled(this.mainContext?.config) ? consumeLocalLastRead(discussionId) : null
    if (this.props.jumpToLastSeen || localLastRead) {
      await this.loadDiscussionToLastSeen(localLastRead || this.props.lastSeenPostId)
      return
    }
    await this.reloadDiscussionLatest()
  }

  async loadDiscussionToLastSeen(knownLastSeenPostId?: number) {
    await hydrateLocalLastRead().catch(() => {})
    const request = this.startRequest(undefined, true)
    if (!request) return
    const discussionId = this.props.id
    if (!knownLastSeenPostId && isLocalLastReadEnabled(this.mainContext?.config)) {
      const localLastRead = consumeLocalLastRead(discussionId)
      if (localLastRead) {
        knownLastSeenPostId = localLastRead
      }
    }
    if (knownLastSeenPostId && Number(knownLastSeenPostId) > 0) {
      this._lastSeenPostId = Number(knownLastSeenPostId)
      this._sessionInitialLastSeenPostId = Number(knownLastSeenPostId)
    }
    this.nyx?.holdErrors()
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
      this.nyx?.releaseErrors(false)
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
    this.setState({
      title: pending.title,
      isBooked: pending.isBooked,
      lastSeenPostId: this._lastSeenPostId,
      advertisementOP: pending.advertisementOP ?? this.state.advertisementOP,
      eventDetail: pending.eventDetail ?? this.state.eventDetail,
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
    this.scrollToIndexAt(index)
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
    const fontSize = this.state.theme?.metrics?.fontSizes?.p || this.mainContext?.theme?.metrics?.fontSizes?.p || 15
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
    this.scrollToPost(unreadIndex + 1, false)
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
    const generation = settingsGeneration()
    let servedFromCache = false
    this.nyx?.holdErrors()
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
        () => this.nyx?.api.getDiscussion(idOrQueryString),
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
          rights: viewerRightsFromDiscussion(res.discussion_common, signedInUsername(this.nyx)),
        }
      }
      if (!res?.posts?.length) {
        const eventDetail = this.eventDetailFromResponse(toEventDetail(res?.discussion_common))
        if (!opts.request && eventDetail) this.setState({ eventDetail })
        return res && !res.error ? 0 : -1
      }
      const advertisementOP = this.getAdvertisementOP(
        res?.discussion_common?.advertisement_specific_data?.advertisement,
        res?.discussion_common?.advertisement_specific_data?.attachments,
      )
      const matchingPosts =
        this.blockedUsers?.length > 0
          ? filterPostsByContent(filterPostsByAuthor(res.posts, this.blockedUsers), this.filters)
          : filterPostsByContent(res.posts, this.filters)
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
      const themeBaseFontSize = this.state.theme!.metrics.fontSizes.p
      const nextPosts = await preparePosts(
        filteredPosts,
        clearPosts ? [] : copyDiscussionPosts((this._pendingDiscussion?.posts ?? this.posts).filter(post => !post?.isClubStart)),
        true,
        themeBaseFontSize,
        this.imageDownloadMaxKb(),
        progress,
        cacheEntry,
      )
      if (!this.isCurrentRequest(request)) return -1
      applyUnreadFlags(nextPosts, this._sessionInitialLastSeenPostId)
      const disc = res?.discussion_common?.discussion
      const title = disc?.name_static
        ? `${disc.name_static}${disc.name_dynamic ? ' ' + disc.name_dynamic : ''}`
        : this.state.title || String(this.state.discussionId || this.props.id || '')
      if (!isDiscussionPermitted(title, this.filters)) {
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
      const eventDetail = this.eventDetailFromResponse(
        toEventDetail(res?.discussion_common) ?? this._pendingDiscussion?.eventDetail ?? this.state.eventDetail,
      )
      const nextState = {
        title,
        isBooked,
        lastSeenPostId: this._lastSeenPostId,
        advertisementOP: fromCache ? advertisementOP || this.state.advertisementOP : advertisementOP,
        eventDetail,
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
        const pagePosts = nextPosts.filter(post => pageIds.has(String(post.id)))
        writeDiscussionPage(generation, discussionId, pageKey, res, pagePosts, header, this.mainContext?.config?.discussionCacheLimit)
          .catch(e => console.warn(e))
      }
      return res?.posts?.length || 0
    } catch (e) {
      if (!this.isCurrentRequest(request)) return -1
      console.warn(e)
      throw e
    } finally {
      if (!opts.request) this.finishRequest(request)
      this.nyx?.releaseErrors(servedFromCache)
    }
  }

  async fetchDiscussionTitle() {
    const request = this.startRequest()
    if (!request) return
    try {
      const res = await this.nyx?.api.getDiscussion(this.props.id)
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
    this.nyx?.holdErrors()
    let servedFromCache = false
    let visible = this.state.isBoardVisible ? this.posts || [] : []
    try {
      const cacheEntry = await cacheEntryPromise
      if (!this.isCurrentRequest(request)) return
      const cachedPosts = exactCachedPosts(cacheEntry, 'board')
      if (!visible.length && cachedPosts.length) {
        const themeBaseFontSize = this.state.theme!.metrics.fontSizes.p
        visible = await preparePosts(
          copyDiscussionPosts(cachedPosts),
          [],
          true,
          themeBaseFontSize,
          this.imageDownloadMaxKb(),
          progress,
          cacheEntry,
        )
        if (!this.isCurrentRequest(request)) return
        servedFromCache = true
        this.publishPosts(visible, undefined, request.id)
      }
      const res = await this.nyx?.api.getDiscussionBoard(discussionId)
      if (!this.isCurrentRequest(request)) return
      progress({ ...event, done: 1 })
      if (!res || res?.error || !res.items || !res.discussion_common) {
        servedFromCache = servedFromCache || visible.length > 0
        console.warn(res)
        return
      }
      const themeBaseFontSize = this.state.theme!.metrics.fontSizes.p
      const board = await preparePosts(
        copyDiscussionPosts(res.items),
        copyDiscussionPosts(visible),
        true,
        themeBaseFontSize,
        this.imageDownloadMaxKb(),
        progress,
        cacheEntry,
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
        writeDiscussionPage(generation, discussionId, 'board', res, board, undefined, this.mainContext?.config?.discussionCacheLimit)
          .catch(e => console.warn(e))
      }
    } catch (e) {
      console.warn(e)
      servedFromCache = servedFromCache || visible.length > 0
    } finally {
      this.finishRequest(request)
      this.nyx?.releaseErrors(servedFromCache)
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

  onPostHeight(postId, height) {
    const update = (posts: any[]) => {
      const index = posts.findIndex(post => post?.id == postId)
      if (index < 0 || !posts[index]?.parsed || height <= posts[index].parsed.height + 2) return posts
      const resized = copyDiscussionPosts(posts)
      resized[index].parsed.height = height
      return assignPostOffsets(resized)
    }
    const previousPosts = this.posts
    const previousHeader = this.header
    const posts = update(previousPosts)
    const header = update(previousHeader)
    if (posts === previousPosts && header === previousHeader) return
    this.publishPosts(posts, header)
    if (this._postHeightTimer) return
    this._postHeightTimer = setTimeout(() => {
      this._postHeightTimer = null
      this.persistPostLayouts([...this.posts, ...this.header])
    }, 50)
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

  scrollToPostById(postId) {
    const posts = this.posts
    const post = posts?.find(p => p.id == postId)
    if (!this.refScroll) {
      return
    }
    setTimeout(() => {
      try {
        if (post?.parsed?.offset != null && post?.parsed?.height != null) {
          this.refScroll.scrollToOffset({
            offset: Math.max(0, post.parsed.offset - post.parsed.height),
            animated: false,
          })
          return
        }
        const postIndex = this.getPostIndexById(postId)
        if (postIndex === undefined || postIndex === null) {
          return
        }
        this.refScroll.scrollToIndex({ index: postIndex, viewPosition: 0, animated: false })
      } catch (e) {
        console.warn(e)
      }
    }, 50)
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
    this.revealPostImage(image)
    const sourceList = imageList?.length > 0 ? imageList : galleryImagesFromPosts(this.posts)
    const { images, imgIndex } = toGalleryImages(image, sourceList)
    this.props.onImages(images, imgIndex)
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
    const fontSize = this.state.theme?.metrics?.fontSizes?.p
    this.publishPosts(fontSize ? applyRevealedImageLayout(copyDiscussionPosts(next), fontSize) : next)
    revealedImages.forEach(img => this.revealPostImage(img))
  }

  async revealPostImageNow(image) {
    if (!this.props.readPage()) return
    const posts = this.posts
    const themeBaseFontSize = this.state.theme!.metrics.fontSizes.p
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

  onPostDelete(postId) {
    if (!this.props.readPage()) return
    const posts = this.posts.filter(p => p.id != postId)
    this.publishPosts(assignPostOffsets(copyDiscussionPosts(posts)))
    const discussionId = this.state.discussionId || this.props.id
    const generation = settingsGeneration()
    runSettingsOperation(async () => {
      if (generation !== settingsGeneration()) return
      await updateDiscussionCache(store => {
        const entry = findCachedDiscussion(store, discussionId)
        return entry ? putCachedDiscussion(store, forgetCachedPost(entry, postId)) : store
      })
    }).catch(e => console.warn(e))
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

  onPostRated(updatedPost) {
    if (updatedPost?.error) {
      return
    }
    if (updatedPost?.location === 'home') {
      this.fetchDiscussionBoard()
    } else if (updatedPost?.location === 'header') {
      this.reloadDiscussionLatest()
    } else {
      const previous = this.posts.find(p => p.id === updatedPost.id)
      if (!previous) return
      const post = { ...previous }
      post.my_rating = updatedPost.my_rating
      post.rating = updatedPost.rating
      const posts = getDistinctPosts([post], this.posts)
      this.publishPosts(posts)
    }
  }

  onDiceRollOrPollVote(updatedPost) {
    if (!updatedPost || updatedPost?.error) {
      return
    }
    if (updatedPost?.location === 'home') {
      this.fetchDiscussionBoard()
    } else if (updatedPost?.location === 'header') {
      this.reloadDiscussionLatest()
    } else {
      const parsedPosts = parsePostsContent([updatedPost])
      const posts = getDistinctPosts(parsedPosts, this.posts)
      this.publishPosts(posts)
    }
  }

  onReminder(post, isReminder) {
    const update = (item: any) => item.id === post.id ? { ...item, reminder: isReminder } : item
    this.publishPosts(this.posts.map(update), this.header.map(update))
  }

  async onSetLastRead(post) {
    if (!post?.discussion_id || !post?.id) {
      return
    }
    const unreadCount = (this.posts || []).filter(
      p => !p?.isClubStart && Number(p?.id) > Number(post.id),
    ).length
    const result = await toggleLocalLastRead(post.discussion_id, post.id, unreadCount)
    if (!this.props.readPage()) return
    if (result.isSet) {
      this._lastSeenPostId = post.id
      this._sessionInitialLastSeenPostId = post.id
      this.publishPosts(withDiscussionUnreadFlags(this.posts, post.id, true))
      this.markDiscussionVisited()
      this.setState({
        localLastReadPostId: post.id,
        lastSeenPostId: post.id,
      })
      if (Platform.OS === 'android') {
        ToastAndroid.showWithGravity(t('lastReadSet'), ToastAndroid.SHORT, ToastAndroid.BOTTOM)
      } else {
        showNotificationBanner({
          title: t('lastReadSet'),
        })
      }
    } else {
      const topId = (this.posts || []).find(p => !p?.isClubStart)?.id
      if (topId) {
        this._lastSeenPostId = topId
        this._sessionInitialLastSeenPostId = topId
        this.publishPosts(withDiscussionUnreadFlags(this.posts, topId, true))
      }
      this.markDiscussionVisited()
      this.setState({
        localLastReadPostId: undefined,
      })
      if (Platform.OS === 'android') {
        ToastAndroid.showWithGravity(t('lastReadCleared'), ToastAndroid.SHORT, ToastAndroid.BOTTOM)
      } else {
        showNotificationBanner({
          title: t('lastReadCleared'),
        })
      }
    }
  }


  eventDetailFromResponse(loaded: EventDetailData | null) {
    if (this._attendanceSaving) {
      return this._freshEventDetail || this.state.eventDetail || loaded
    }
    if (
      loaded &&
      this.state.eventDetail &&
      eventDetailContentKey(loaded) === eventDetailContentKey(this.state.eventDetail)
    ) {
      return this.state.eventDetail
    }
    return loaded
  }

  async loadEventDetail(discussionId: string | number, epoch: number) {
    const res = await this.nyx?.api.getDiscussion(`${discussionId}`)
    if (epoch !== this._eventDetailEpoch || res?.error) {
      return null
    }
    return toEventDetail(res?.discussion_common)
  }

  async reloadEventAttendees() {
    if (this._attendanceSaving) {
      await this._attendanceDone
      return
    }
    const discussionId = this.state.discussionId ?? this.props.id
    if (!this.nyx || discussionId == null) {
      return
    }
    const epoch = this._eventDetailEpoch
    const fresh = await this.loadEventDetail(discussionId, epoch)
    if (!fresh || epoch !== this._eventDetailEpoch || this._attendanceSaving) {
      return
    }
    this._freshEventDetail = fresh
    await new Promise<void>(resolve => this.setState({ eventDetail: fresh }, () => resolve()))
  }

  async setEventAttendance(next: MyAttendance) {
    const current = this.state.eventDetail
    const discussionId = this.state.discussionId ?? this.props.id
    if (!current || !this.nyx || this._attendanceSaving || current.myAttendance === next || discussionId == null) {
      return
    }
    this._eventDetailEpoch += 1
    const epoch = this._eventDetailEpoch
    this._attendanceSaving = true
    this._freshEventDetail = null
    let resolveDone = () => {}
    this._attendanceDone = new Promise(resolve => {
      resolveDone = resolve
    })
    // Keep the previous attendee list. The discussion reload replaces the names.
    let settled = applyMyAttendance(current, '', next)
    let posted = false
    this.setState({ isAttendanceSaving: true, eventDetail: settled })
    try {
      const res = await this.nyx.api.setEventAttendance(discussionId, next)
      if (epoch !== this._eventDetailEpoch) {
        return
      }
      if (res?.error) {
        settled = current
        return
      }
      posted = true
      const fresh = await this.loadEventDetail(discussionId, epoch)
      if (epoch !== this._eventDetailEpoch) {
        return
      }
      if (fresh) {
        settled = fresh
        this._freshEventDetail = fresh
      }
    } catch {
      if (!posted) {
        settled = current
      }
    } finally {
      if (epoch !== this._eventDetailEpoch) {
        resolveDone()
        return
      }
      this.setState({ isAttendanceSaving: false, eventDetail: settled }, () => {
        this._attendanceSaving = false
        resolveDone()
      })
    }
  }

  async bookmarkDiscussion(categoryId?) {
    const newIsBooked = !this.state.isBooked
    if (newIsBooked && categoryId === undefined) {
      if (!this.state.bookmarkCategories?.length) {
        const bookmarksRes = await this.nyx?.api.getBookmarks(false)
        const categories = bookmarksRes?.bookmarks?.filter(c => c.category?.id > -2).map(c => c.category) || []
        this.setState({ bookmarkCategories: categories })
      }
      this.setState({ isCategoryPickerVisible: true })
      return
    }
    const request = this.startRequest()
    this.setState({ isBooked: newIsBooked })
    try {
      await this.nyx?.api.bookmarkDiscussion(this.props.id, newIsBooked, categoryId)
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
      const res = await this.nyx?.api.getDiscussion(`${discussionId}/id/${postId}/replies`) // todo replies endpoint for proper type check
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

    if (isLlmAssistantAvailable({ ...(this.mainContext?.config || this.config), ...getLlmCredentials() })) {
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
  handleReminder = (post, isReminder) => this.onReminder(post, isReminder)
  handleSetLastRead = p => this.onSetLastRead(p)
  handlePostHeight = (postId, height) => this.onPostHeight(postId, height)

  renderItem = ({ item }) => (
    <PostComponent
      key={item.id}
      post={item}
      nyx={this.nyx!}
      isHeaderInteractive={!item.isClubStart}
      isReply={false}
      isUnread={!!item.new && !item.isClubStart}
      isLocalLastRead={this.state.localLastReadPostId === item.id}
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
    const { theme } = this.state
    if (!theme) {
      return null
    }
    const { requestId, progress, posts, header } = this.props.page
    const isListing = this.state.isListing || isListingDiscussion(this.state.title, posts)
    const listData = this.state.isHeaderVisible ? header : posts
    const listEmpty = !listData.length
    const isFetching = requestId !== null
    const loadSteps = progress.steps
    const progressMode = resolveFetchProgressMode(this.mainContext?.config, listEmpty ? 'enter' : 'more')
    const showProgress = progressMode !== 'off' && isFetching
    const loadActive = showProgress && loadSteps.length > 0
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <BookmarkCategoriesDialog
          isVisible={this.state.isCategoryPickerVisible}
          categories={this.state.bookmarkCategories || []}
          onCancel={() => this.setState({ isCategoryPickerVisible: false })}
          onCategoryId={id => this.bookmarkDiscussion(id)}
        />
        <FabComponent
          isVisible={Boolean(this.state.isSubmenuVisible && this.state.isScreenFocused && this.props.navigation.isFocused())}
          iconOpen={isListing ? 'arrow-left' : 'message'}
          paddingBottom={this.config?.isBottomTabs ? 45 : 0}
          actions={this.getFabActions()}
          backgroundColor={theme.colors.primary}
          onPress={isOpen => {
            if (isOpen && !isListing) {
              this.showMsgBox()
            }
          }}
        />
        <DiscussionFilterBarComponent
          nyx={this.nyx!}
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
          <View style={{ marginTop: 50 }}>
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
          extraData={`${this.state.localLastReadPostId || ''}_${this.state.theme?.isDark ? '1' : '0'}`}
          nestedScrollEnabled={true}
          removeClippedSubviews={Platform.OS === 'android'}
          windowSize={7}
          maxToRenderPerBatch={10}
          updateCellsBatchingPeriod={50}
          initialScrollIndex={listEmpty ? undefined : this.state.initialScrollIndex}
          keyExtractor={item => `${item.uuid || item.id}`}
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
          style={{
            flex: 1,
            marginTop: loadActive && !listEmpty ? 0 : 50,
            backgroundColor: theme.colors.background,
          }}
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
            this.state.eventDetail &&
            !this.props.showReplies &&
            !this.state.isHeaderVisible &&
            !this.state.isBoardVisible ? (
              <EventDetailComponent
                detail={this.state.eventDetail}
                isAttendanceSaving={this.state.isAttendanceSaving}
                onAttendance={attendance => this.setEventAttendance(attendance)}
                onReloadAttendees={() => this.reloadEventAttendees()}
                onImage={(image, images) => this.showImages(image, images)}
                onOpenDiscussion={(discussionId, postId) => this.showPost(discussionId, postId)}
              />
            ) : null
          }
          ListFooterComponent={() =>
            isFetching && !listEmpty && !showProgress ? (
              <ActivityIndicator size="large" color={theme.colors.primary} />
            ) : null
          }
          getItemLayout={(data, index) => {
            const length = (data && data[index]?.parsed?.height) || 300
            return {
              length,
              offset: Math.max(0, ((data && data[index]?.parsed?.offset) || index * 300) - length),
              index,
            }
          }}
          initialNumToRender={30}
          onScrollToIndexFailed={error => this.onScrollToIndexFailed(error)}
          renderItem={this.renderItem}
        />
        {/*(todo avoid Portal if possible, esp. with TextInput child)*/}
        {/*<Portal>*/}
        <MessageBoxDialog
          ref={r => (this.refMsgBoxDialog = r)}
          nyx={this.nyx!}
          params={{ discussionId: this.props.id }}
          isVisible={false}
          onDismiss={() => this.setState({ isSubmenuVisible: true, isMsgBoxVisible: false })}
          onSend={() => {
            this.setState({ isSubmenuVisible: true, isMsgBoxVisible: false })
            this.reloadDiscussionLatest(true)
          }}
        />
        {/*</Portal>*/}
      </View>
    )
  }
}
