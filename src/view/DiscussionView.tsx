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
  cachedPageResponse,
  CLUB_START_POST_ID,
  discussionQueryParts,
  eventDetailContentKey,
  exactCachedPosts,
  findCachedDiscussion,
  forgetCachedPost,
  normalizeDiscussionCacheLimit,
  putCachedDiscussion,
  readCachedDiscussion,
  syncCachedPage,
  syncCachedPosts,
  touchCachedDiscussion,
  updateDiscussionCache,
  filterPostsByAuthor,
  filterPostsByContent,
  getOldestUnreadIndex,
  initialOlderEndState,
  newerPageScrollIndex,
  noteOlderPage,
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
  emptyFetchProgress,
  FetchProgressEvent,
  FetchProgressState,
  preparePosts,
  reduceFetchProgress,
  resolveFetchProgressMode,
  revealImageInPosts,
  t,
  consumeLocalLastRead,
  getLocalLastRead,
  hydrateLocalLastRead,
  isLocalLastReadEnabled,
  showNotificationBanner,
  toggleLocalLastRead,
  Theme,
  toEventDetail,
  wait,
} from '../lib'

type Props = {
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
  sharedText?: string
  sharedFile?: any
  sharedAt?: number
  onDiscussionFetched: Function
  onImages: Function
  // onHeaderSwipe: Function,
}
type State = {
  title: string
  discussionId?: string | number
  advertisementOP: any
  eventDetail: EventDetailData | null
  posts: any[]
  images: any[]
  header: any[]
  board: any[]
  bookmarkCategories: any[]
  lastSeenPostId?: number
  localLastReadPostId?: number
  filterText: string
  filterRating: number
  filterUser: string
  hasBoard: boolean
  hasHeader: boolean
  imgPrefetchProgress: { length: number; done: number }
  isBooked: boolean
  isCategoryPickerVisible: boolean
  isBoardVisible: boolean
  isHeaderVisible: boolean
  isSubmenuVisible: boolean
  isMsgBoxVisible: boolean
  isFetching: boolean
  fetchProgress: FetchProgressState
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
  fetchLock = false
  _attendanceSaving = false
  _attendanceDone: Promise<void> = Promise.resolve()
  _eventDetailEpoch = 0
  _freshEventDetail: EventDetailData | null = null
  _posts: any[] = []
  _lastSeenPostId?: number
  _sessionInitialLastSeenPostId?: number
  _pendingDiscussion: any = null
  _skipJumpToLastSeen = false
  _olderEnd = initialOlderEndState()
  _clubStartPost: any = null
  _agentPolicy?: { rule: ReturnType<typeof parseAgentRule>; rights: ReturnType<typeof viewerRightsFromDiscussion> }
  _listGeneration = 0
  _olderMiss = false
  _revealQueue: Promise<void> = Promise.resolve()
  refScroll: any
  refMsgBoxDialog: any
  navFocusListener?: Function
  navBlurListener?: Function
  _lastHandledSharedText?: string
  _lastHandledSharedFile?: any
  _lastHandledSharedAt?: number
  constructor(props) {
    super(props)
    this.state = {
      title: '',
      discussionId: undefined,
      advertisementOP: null,
      eventDetail: null,
      posts: [],
      images: [],
      header: [],
      board: [],
      bookmarkCategories: [],
      lastSeenPostId: props.lastSeenPostId,
      localLastReadPostId: undefined,
      filterText: '',
      filterRating: 0,
      filterUser: '',
      hasBoard: false,
      hasHeader: false,
      imgPrefetchProgress: { length: 0, done: 0 },
      isBooked: false,
      isCategoryPickerVisible: false,
      isBoardVisible: false,
      isHeaderVisible: false,
      isSubmenuVisible: false,
      isMsgBoxVisible: false,
      isFetching: false,
      fetchProgress: emptyFetchProgress(),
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

  componentDidMount() {
    this.markDiscussionVisited()
    this.config = this.context.config
    this.nyx = this.context.nyx
    this.filters = [...this.context.filters]
    this.blockedUsers = [...this.context.blockedUsers]
    this.navFocusListener = this.props.navigation.addListener('focus', () => {
      this.setState({ isScreenFocused: true })
      if (!this.state.isMsgBoxVisible) {
        this.setState({ isSubmenuVisible: true })
      }
      this.revealLoadedPlaceholders()
      this._olderMiss = false
      this.handleSharedContent()
    })
    this.navBlurListener = this.props.navigation.addListener('blur', () => {
      this.setState({ isScreenFocused: false, isSubmenuVisible: false })
    })
    this.setFocusOnStart()
    this.setTheme()
    if (isLocalLastReadEnabled(this.context?.config) && (this.props.postId || this.props.showBoard || this.props.showRights || this.props.showStats)) {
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

  componentDidUpdate(prevProps: Props) {
    if (this.context?.theme && this.context.theme !== this.state.theme) {
      this.setTheme()
    }
    if (this.props.id && this.props.id !== prevProps.id) {
      this._sessionInitialLastSeenPostId =
        this.props.lastSeenPostId && Number(this.props.lastSeenPostId) > 0
          ? Number(this.props.lastSeenPostId)
          : undefined
      this._lastSeenPostId = this._sessionInitialLastSeenPostId
      this._posts = []
      this._olderEnd = initialOlderEndState()
      this._clubStartPost = null
      this._listGeneration += 1
      this.setState({ discussionId: this.props.id, posts: [], isFetching: true, fetchProgress: emptyFetchProgress() }, () => {
        this.loadInitialDiscussion()
      })
    }
    this.handleSharedContent()
  }

  handleSharedContent() {
    const isNewShare = Boolean(this.props.sharedAt && this.props.sharedAt !== this._lastHandledSharedAt)
    const hasText = Boolean(this.props.sharedText && (this.props.sharedText !== this._lastHandledSharedText || isNewShare))
    const hasFile = Boolean(this.props.sharedFile && (this.props.sharedFile !== this._lastHandledSharedFile || isNewShare))
    if (hasText || hasFile) {
      this._lastHandledSharedText = this.props.sharedText
      this._lastHandledSharedFile = this.props.sharedFile
      this._lastHandledSharedAt = this.props.sharedAt
      const tryOpen = (attempt = 0) => {
        if (this.refMsgBoxDialog) {
          this.refMsgBoxDialog.showDialog()
          if (this.props.sharedText) {
            this.refMsgBoxDialog.addText(this.props.sharedText)
          }
          if (this.props.sharedFile) {
            this.refMsgBoxDialog.uploadCustomFile(this.props.sharedFile)
          }
        } else if (attempt < 10) {
          setTimeout(() => tryOpen(attempt + 1), 200)
        }
      }
      setTimeout(() => tryOpen(), 300)
    }
  }

  markDiscussionVisited() {
    if (this.context?.refs) {
      this.context.refs.lastDiscussionViewedAt = Date.now()
    }
  }

  componentWillUnmount() {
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
    this.setState({ theme: this.context.theme })
  }

  imageDownloadMaxKb() {
    return this.context?.config?.imageDownloadMaxKb ?? this.config?.imageDownloadMaxKb
  }

  discussionCacheOn() {
    return this.context?.config?.isDiscussionCacheEnabled !== false
  }

  async saveDiscussionPage(discussionId, pageKey, res, posts, header?) {
    if (!this.discussionCacheOn() || !discussionId) {
      return
    }
    const limit = normalizeDiscussionCacheLimit(this.context?.config?.discussionCacheLimit)
    await updateDiscussionCache(current => {
      let next = touchCachedDiscussion(current, discussionId, limit)
      let entry = findCachedDiscussion(next, discussionId)
      if (!entry) {
        return current
      }
      entry = syncCachedPage(entry, pageKey, posts || [])
      if (header?.length) {
        entry = syncCachedPage(entry, 'header', header)
      }
      if (res?.discussion_common) {
        const rawHeader = res.discussion_common.discussion_specific_data?.header
        const common = Array.isArray(rawHeader)
          ? {
              ...res.discussion_common,
              discussion_specific_data: {
                ...res.discussion_common.discussion_specific_data,
                header: rawHeader.map(item => {
                  if (!item || typeof item !== 'object' || !('parsed' in item)) {
                    return item
                  }
                  const copy = { ...item }
                  delete copy.parsed
                  return copy
                }),
              },
            }
          : res.discussion_common
        entry = { ...entry, common }
      }
      next = putCachedDiscussion(next, entry)
      return { ...next, discussions: next.discussions.slice(0, limit) }
    })
  }

  persistPostLayouts(posts?: any[]) {
    const discussionId = this.state.discussionId ? this.state.discussionId : this.props.id
    if (!this.discussionCacheOn() || !discussionId || !Array.isArray(posts) || !posts.length) {
      return
    }
    updateDiscussionCache(current => {
      const entry = findCachedDiscussion(current, discussionId)
      if (!entry) {
        return current
      }
      const updated = syncCachedPosts(entry, posts)
      return updated === entry ? current : putCachedDiscussion(current, updated)
    }).catch(e => console.warn(e))
  }

  async reloadDiscussionLatest(andScrollToTop = false) {
    await this.fetchDiscussion(this.state.discussionId ? this.state.discussionId : this.props.id)
    if (andScrollToTop) {
      this.scrollToTop(true)
    }
  }

  async loadInitialDiscussion() {
    await hydrateLocalLastRead().catch(() => {})
    const discussionId = this.state.discussionId ? this.state.discussionId : this.props.id
    const localLastRead = isLocalLastReadEnabled(this.context?.config) ? consumeLocalLastRead(discussionId) : null
    if (this.props.jumpToLastSeen || localLastRead) {
      await this.loadDiscussionToLastSeen(localLastRead || this.props.lastSeenPostId)
      return
    }
    await this.reloadDiscussionLatest()
  }

  async loadDiscussionToLastSeen(knownLastSeenPostId?: number) {
    await hydrateLocalLastRead().catch(() => {})
    const discussionId = this.props.id
    if (!knownLastSeenPostId && isLocalLastReadEnabled(this.context?.config)) {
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
    this.fetchLock = true
    this._pendingDiscussion = null
    this.setState({ isFetching: true, lastSeenPostId: knownLastSeenPostId, fetchProgress: emptyFetchProgress() })
    try {
      let lastSeenPostId = knownLastSeenPostId ?? this._lastSeenPostId
      if (!lastSeenPostId) {
        await this.fetchDiscussion(discussionId, true, { holdLock: true, deferUi: true })
        lastSeenPostId = this._lastSeenPostId
        if (!lastSeenPostId) {
          this.commitDeferredDiscussion(false)
          return
        }
      }
      if (!this._sessionInitialLastSeenPostId && lastSeenPostId && Number(lastSeenPostId) > 0) {
        this._sessionInitialLastSeenPostId = Number(lastSeenPostId)
      }
      let olderLoaded = 0
      try {
        olderLoaded = await this.fetchDiscussion(`${discussionId}?order=older_than&from_id=${Number(lastSeenPostId) + 1}`, true, {
          holdLock: true,
          deferUi: true,
        })
      } catch (e) {
        olderLoaded = -1
      }
      if (olderLoaded <= 0 && !this._pendingDiscussion) {
        try {
          await this.fetchDiscussion(discussionId, true, { holdLock: true, deferUi: true })
        } catch (e) {
          // fallback failed
        }
      }
      try {
        await this.fetchDiscussion(`${discussionId}?order=newer_than&from_id=${lastSeenPostId}`, false, {
          holdLock: true,
          deferUi: true,
        })
      } catch (e) {
        // newer_than may fail offline or when empty, older posts are already loaded
      }
      if (!this._pendingDiscussion && this._posts.length === 0) {
        try {
          await this.fetchDiscussion(discussionId, true, { holdLock: true, deferUi: true })
        } catch (e) {
          // fallback failed
        }
      }
      this.commitDeferredDiscussion(true)
    } finally {
      this.fetchLock = false
      this.setState({ isFetching: false })
      this.nyx?.releaseErrors(false)
    }
  }

  commitDeferredDiscussion(aroundLastSeen = false) {
    const pending = this._pendingDiscussion
    if (!pending) {
      return
    }
    this._pendingDiscussion = null
    applyUnreadFlags(this._posts, this._sessionInitialLastSeenPostId)
    const firstUnreadIndex = aroundLastSeen ? getOldestUnreadIndex(this._posts, this._lastSeenPostId) : 0
    if (aroundLastSeen) {
      this._skipJumpToLastSeen = true
    }
    this.setState({
      title: pending.title,
      images: galleryImagesFromPosts(this._posts),
      isBooked: pending.isBooked,
      header: pending.header,
      lastSeenPostId: this._lastSeenPostId,
      posts: this._posts,
      advertisementOP: pending.advertisementOP ?? this.state.advertisementOP,
      eventDetail: pending.eventDetail ?? this.state.eventDetail,
      imgPrefetchProgress: { length: 0, done: 0 },
      hasBoard: pending.hasBoard,
      hasHeader: pending.hasHeader,
      isListing: this.state.isListing || pending.isListing || isListingDiscussion(pending.title, this._posts),
      isFetching: false,
      initialScrollIndex: aroundLastSeen ? firstUnreadIndex : undefined,
      listEpoch: aroundLastSeen ? (this.state.listEpoch || 0) + 1 : this.state.listEpoch,
    })
    this.onDiscussionFetched(pending.title, pending.uploadedFiles)
  }

  async loadDiscussionTop() {
    const discussionId = this.state.discussionId ? this.state.discussionId : this.props.id
    const posts = this._posts.length ? this._posts : this.state.posts
    const topPostId = posts.length > 0 && posts[0].id
    if (!topPostId) {
      return
    }
    const beforeIds = posts.map(post => post.id)
    const queryString = `${discussionId}?order=newer_than&from_id=${topPostId}`
    const addedLen = await this.fetchDiscussion(queryString)
    if (!(addedLen > 0)) {
      return
    }
    const nextPosts = this._posts.length ? this._posts : this.state.posts
    const index = newerPageScrollIndex(nextPosts, beforeIds)
    if (index == null) {
      return
    }
    this.scrollToIndexAt(index)
  }

  async loadDiscussionBottom() {
    if (
      this._olderMiss ||
      this._olderEnd.reached ||
      this._olderEnd.attempts >= OLDER_END_FETCH_LIMIT ||
      this.fetchLock ||
      this.state.isHeaderVisible ||
      this.state.isBoardVisible
    ) {
      return
    }
    const posts = (this._posts.length ? this._posts : this.state.posts).filter(post => !post?.isClubStart)
    if (posts.length < 20) {
      return // prevent reloading of new discussion, todo variable min len
    }
    const bottomPostId = posts.length > 0 && posts[posts.length - 1].id
    if (!bottomPostId) {
      return
    }
    const discussionId = this.state.discussionId ? this.state.discussionId : this.props.id
    const queryString = `${discussionId}?order=older_than&from_id=${bottomPostId}`
    const generation = this._listGeneration
    let added = -1
    try {
      added = await this.fetchDiscussion(queryString)
    } catch (e) {
      this._olderMiss = true
      return
    }
    if (added < 0) {
      this._olderMiss = true
      return
    }
    if (generation !== this._listGeneration) {
      return
    }
    const next = noteOlderPage(this._olderEnd, added)
    this._olderEnd = { attempts: next.attempts, reached: next.reached }
    if (next.showStart) {
      await this.showClubStart(generation)
    }
  }

  async showClubStart(generation = this._listGeneration) {
    if (generation !== this._listGeneration || this._posts.some(post => post?.isClubStart)) {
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
    const fontSize = this.state.theme?.metrics?.fontSizes?.p || this.context?.theme?.metrics?.fontSizes?.p || 15
    const prepared = await preparePosts([marker], [], true, fontSize, this.imageDownloadMaxKb())
    if (generation !== this._listGeneration || this._posts.some(post => post?.isClubStart)) {
      return
    }
    const start = prepared?.[0]
    if (!start?.parsed) {
      return
    }
    this._clubStartPost = start
    const base = (this._posts.length ? this._posts : this.state.posts).filter(post => !post?.isClubStart)
    const posts = assignPostOffsets([...base, start])
    this._posts = posts
    this.setState({ posts })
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
    const posts = this._posts.length ? this._posts : this.state.posts
    const unreadIndex = getOldestUnreadIndex(posts, lastSeenPostId)
    this.scrollToPost(unreadIndex + 1, false)
  }

  trackLoad = (event: FetchProgressEvent) => {
    this.setState(state => ({ fetchProgress: reduceFetchProgress(state.fetchProgress, event) }))
  }

  trackScoped = (scope: string, scopeLabel: string) => (event: FetchProgressEvent) => {
    this.trackLoad({
      ...event,
      id: `${scope}:${event.id}`,
      label: event.label || `${t(`load.${event.id}`)} · ${scopeLabel}`,
    })
  }

  async fetchDiscussion(idOrQueryString, clearPosts = false, opts: { holdLock?: boolean; deferUi?: boolean } = {}) {
    const { filterText, filterRating, filterUser } = this.state
    const request = { id: 'request', label: t('load.discussion'), done: 0, total: 1 }
    if (clearPosts) {
      this._olderEnd = initialOlderEndState()
      this._clubStartPost = null
      this._listGeneration += 1
      this._olderMiss = false
    }
    if (!opts.holdLock) {
      if (this.fetchLock) {
        return -1
      }
      this.fetchLock = true
      this.setState({ isFetching: true, fetchProgress: reduceFetchProgress(emptyFetchProgress(), request) })
    } else {
      this.trackLoad(request)
    }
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
      const queryParts = discussionQueryParts(String(idOrQueryString))
      const cacheOn = this.discussionCacheOn()
      const cacheEntryPromise = cacheOn
        ? readCachedDiscussion(queryParts.discussionId).catch(() => null)
        : Promise.resolve(null)
      let fromCache = false
      let res
      try {
        res = await this.nyx?.api.getDiscussion(idOrQueryString)
      } catch (e) {
        const cacheEntry = await cacheEntryPromise
        const cached = cacheEntry ? cachedPageResponse(cacheEntry, queryParts.pageKey) : null
        if (!cached) {
          throw e
        }
        res = cached
        fromCache = true
      }
      const cacheEntry = await cacheEntryPromise
      if (!fromCache && res && !res.error) {
        this._olderMiss = false
      }
      if (!fromCache && (!res || res.error)) {
        const cached = cacheEntry ? cachedPageResponse(cacheEntry, queryParts.pageKey) : null
        if (cached) {
          res = cached
          fromCache = true
        }
      }
      if (fromCache) {
        servedFromCache = true
      }
      const requestBytes = !servedFromCache && res?.posts ? JSON.stringify(res).length : 0
      this.trackLoad({ ...request, done: 1, networkBytes: requestBytes })
      if (res?.discussion_common) {
        this._agentPolicy = {
          rule: parseAgentRule(agentRuleSource(res.discussion_common.discussion_specific_data?.header)),
          rights: viewerRightsFromDiscussion(res.discussion_common, signedInUsername(this.nyx)),
        }
      }
      if (!res?.posts?.length) {
        const eventDetail = this.eventDetailFromResponse(toEventDetail(res?.discussion_common))
        if (!opts.holdLock) {
          this.setState(eventDetail ? { isFetching: false, eventDetail } : { isFetching: false })
        }
        return res && !res.error ? 0 : -1
      }
      const advertisementOP = this.getAdvertisementOP(
        res?.discussion_common?.advertisement_specific_data?.advertisement,
        res?.discussion_common?.advertisement_specific_data?.attachments,
      )
      const filteredPosts =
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
      applyUnreadFlags(filteredPosts, this._sessionInitialLastSeenPostId)
      const themeBaseFontSize = this.state.theme!.metrics.fontSizes.p
      const nextPosts = await preparePosts(
        filteredPosts,
        clearPosts ? [] : this._posts.filter(post => !post?.isClubStart),
        true,
        themeBaseFontSize,
        this.imageDownloadMaxKb(),
        this.trackLoad,
        cacheEntry,
      )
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
        const previousHeader = this._pendingDiscussion?.header || this.state.header || []
        header = await preparePosts(
          header,
          previousHeader,
          true,
          themeBaseFontSize,
          this.imageDownloadMaxKb(),
          this.trackScoped('header', t('load.header')),
          cacheEntry,
        )
      }
      const postsForList =
        !clearPosts && this._olderEnd.reached && this._clubStartPost
          ? assignPostOffsets([...nextPosts.filter(post => !post?.isClubStart), this._clubStartPost])
          : nextPosts
      this._posts = postsForList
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
      const images = galleryImagesFromPosts(postsForList)
      const nextState = {
        title,
        images,
        isBooked,
        header,
        lastSeenPostId: this._lastSeenPostId,
        posts: postsForList,
        advertisementOP: fromCache ? advertisementOP || this.state.advertisementOP : advertisementOP,
        eventDetail,
        isFetching: opts.holdLock ? true : false,
        imgPrefetchProgress: { length: 0, done: 0 },
        hasBoard: res?.discussion_common?.discussion?.has_home,
        hasHeader: res?.discussion_common?.discussion?.has_header,
        isListing: this.state.isListing || this._pendingDiscussion?.isListing || isListingDiscussion(title, res.posts),
      }
      this._pendingDiscussion = { ...nextState, uploadedFiles }
      if (!opts.deferUi) {
        this.setState(nextState)
        this.onDiscussionFetched(title, uploadedFiles)
      }
      const hadMissingCachedLayouts =
        fromCache &&
        !!cacheEntry &&
        [...(filteredPosts || []), ...(res?.discussion_common?.discussion_specific_data?.header || [])].some(
          post => post?.id != null && !(cacheEntry.posts?.[String(post.id)]?.height > 0),
        )
      if (!fromCache || hadMissingCachedLayouts) {
        const pageIds = new Set((filteredPosts || []).map(post => String(post.id)))
        const pagePosts = nextPosts.filter(post => pageIds.has(String(post.id)))
        this.saveDiscussionPage(queryParts.discussionId, queryParts.pageKey, res, pagePosts, header).catch(e =>
          console.warn(e),
        )
      }
      return res?.posts?.length || 0
    } catch (e) {
      console.warn(e)
      if (!opts.holdLock) {
        this.setState({ isFetching: false })
      }
      throw e
    } finally {
      if (!opts.holdLock) {
        this.fetchLock = false
      }
      this.nyx?.releaseErrors(servedFromCache)
    }
  }

  async fetchDiscussionTitle() {
    const res = await this.nyx?.api.getDiscussion(this.props.id)
    const discussion = res?.discussion_common?.discussion
    if (!discussion?.name_static) {
      return
    }
    const title = `${discussion.name_static}${discussion.name_dynamic ? ' ' + discussion.name_dynamic : ''}`
    this.setState({ title })
    this.onDiscussionFetched(title)
  }

  async fetchDiscussionBoard() {
    const request = { id: 'request', label: t('load.board'), done: 0, total: 1 }
    this.setState({ isFetching: true, fetchProgress: reduceFetchProgress(emptyFetchProgress(), request) })
    const discussionId = this.props.id
    const cacheOn = this.discussionCacheOn()
    const cacheEntryPromise = cacheOn
      ? readCachedDiscussion(discussionId).catch(() => null)
      : Promise.resolve(null)
    this.nyx?.holdErrors()
    let servedFromCache = false
    let visible = this.state.isBoardVisible ? this._posts || [] : []
    try {
      const cacheEntry = await cacheEntryPromise
      const cachedPosts = exactCachedPosts(cacheEntry, 'board')
      if (!visible.length && cachedPosts.length) {
        const themeBaseFontSize = this.state.theme!.metrics.fontSizes.p
        visible = await preparePosts(
          cachedPosts,
          [],
          true,
          themeBaseFontSize,
          this.imageDownloadMaxKb(),
          this.trackLoad,
          cacheEntry,
        )
        servedFromCache = true
        this._posts = visible
        this.setState({
          posts: visible,
          images: galleryImagesFromPosts(visible),
          isFetching: true,
        })
      }
      const res = await this.nyx?.api.getDiscussionBoard(discussionId)
      this.trackLoad({ ...request, done: 1 })
      if (!res || res?.error || !res.items || !res.discussion_common) {
        servedFromCache = servedFromCache || visible.length > 0
        console.warn(res)
        this.setState({ isFetching: false })
        return
      }
      const themeBaseFontSize = this.state.theme!.metrics.fontSizes.p
      const board = await preparePosts(
        res.items,
        visible,
        true,
        themeBaseFontSize,
        this.imageDownloadMaxKb(),
        this.trackLoad,
        cacheEntry,
      )
      const title = `${res.discussion_common.discussion.name_static}${
        res.discussion_common.discussion.name_dynamic ? ' ' + res.discussion_common.discussion.name_dynamic : ''
      }`
      const isBooked = res?.discussion_common?.bookmark?.bookmark
      const images = galleryImagesFromPosts(board)
      this._posts = board
      servedFromCache = false
      this.setState({
        title,
        images,
        isBooked,
        posts: board,
        isFetching: false,
        isListing: this.state.isListing || isListingDiscussion(title, res.items),
      })
      this.onDiscussionFetched(title)
      this.saveDiscussionPage(discussionId, 'board', res, board).catch(e => console.warn(e))
    } catch (e) {
      console.warn(e)
      servedFromCache = servedFromCache || visible.length > 0
      this.setState({ isFetching: false })
    } finally {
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

  async setFilters({ user, text, rating }) {
    this.setState({ filterUser: user, filterText: text, filterRating: rating })
    await wait()
    await this.fetchDiscussion(this.state.discussionId ? this.state.discussionId : this.props.id, true)
  }

  getStoredPostById(postId) {
    return this.state?.posts?.filter(p => p.id == postId)[0]
  }

  onPostHeight(postId, height) {
    const lists = [this._posts, this.state.posts, this.state.header].filter(list => Array.isArray(list) && list.length)
    let changed = false
    const seen = new Set<any[]>()
    lists.forEach(list => {
      if (seen.has(list)) {
        return
      }
      seen.add(list)
      const post = list.find(item => item?.id == postId)
      if (!post?.parsed || height <= post.parsed.height + 2) {
        return
      }
      post.parsed.height = height
      assignPostOffsets(list)
      changed = true
    })
    if (!changed || this._postHeightTimer) {
      return
    }
    this._postHeightTimer = setTimeout(() => {
      this._postHeightTimer = null
      if (Array.isArray(this.state.posts)) {
        this.setState({ posts: this.state.posts.slice() })
      }
      this.persistPostLayouts([...(this._posts || []), ...(this.state.header || [])])
    }, 50)
  }

  getPostIndexById(postId) {
    const posts = this._posts?.length ? this._posts : this.state.posts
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
    const posts = this._posts.length ? this._posts : this.state.posts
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
    const sourceList = imageList?.length > 0 ? imageList : galleryImagesFromPosts(this.state.posts)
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

  publishPosts(posts) {
    this._posts = posts
    this.setState({
      posts: posts.slice(),
      images: galleryImagesFromPosts(posts),
    })
  }

  revealLoadedPlaceholders() {
    const posts = (this._posts.length ? this._posts : this.state.posts).slice()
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
    this.publishPosts(fontSize ? applyRevealedImageLayout(next, fontSize) : next)
    revealedImages.forEach(img => this.revealPostImage(img))
  }

  async revealPostImageNow(image) {
    const posts = (this._posts.length ? this._posts : this.state.posts).slice()
    const themeBaseFontSize = this.state.theme!.metrics.fontSizes.p
    const immediate = applyRevealedImageToPosts(posts, image)
    const base = immediate.some((post, index) => post !== posts[index])
      ? applyRevealedImageLayout(immediate, themeBaseFontSize)
      : posts
    if (base !== posts) {
      this.publishPosts(base)
    }
    const nextPosts = await revealImageInPosts(base, image, themeBaseFontSize)
    if (nextPosts !== base) {
      this.publishPosts(nextPosts)
    }
    if (nextPosts !== posts) {
      this.persistPostLayouts(nextPosts)
    }
  }

  onPostDelete(postId) {
    const posts = this.state.posts.filter(p => p.id != postId)
    this._posts = posts
    this.setState({ posts })
    const discussionId = this.state.discussionId || this.props.id
    updateDiscussionCache(store => {
      const entry = findCachedDiscussion(store, discussionId)
      if (!entry) {
        return store
      }
      return putCachedDiscussion(store, forgetCachedPost(entry, postId))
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
      const post = { ...this.state.posts.filter(p => p.id === updatedPost.id)[0] }
      post.my_rating = updatedPost.my_rating
      post.rating = updatedPost.rating
      const posts = getDistinctPosts([post], this.state.posts)
      this._posts = posts
      this.setState({ posts, images: galleryImagesFromPosts(posts) })
    }
  }

  onDiceRollOrPollVote(updatedPost) {
    if (!updatedPost || updatedPost?.error) {
      return
    }
    if (updatedPost?.location === 'home') {
      this.fetchDiscussionBoard()
    } else if (updatedPost?.location === 'header') {
      // const parsedHeader = parsePostsContent([updatedPost])
      // const header = getDistinctPosts(parsedHeader, this.state.header)
      // this.setState({ header }) // todo proper model
      this.reloadDiscussionLatest()
    } else {
      const parsedPosts = parsePostsContent([updatedPost])
      const posts = getDistinctPosts(parsedPosts, this.state.posts)
      this._posts = posts
      this.setState({ posts })
    }
  }

  onReminder(post, isReminder) {
    const p = { ...post, reminder: isReminder }
    const posts = getDistinctPosts([p], this.state.posts)
    this._posts = posts
    this.setState({ posts })
  }

  async onSetLastRead(post) {
    if (!post?.discussion_id || !post?.id) {
      return
    }
    const unreadCount = (this._posts || []).filter(
      p => !p?.isClubStart && Number(p?.id) > Number(post.id),
    ).length
    const result = await toggleLocalLastRead(post.discussion_id, post.id, unreadCount)
    if (result.isSet) {
      this._lastSeenPostId = post.id
      this._sessionInitialLastSeenPostId = post.id
      applyUnreadFlags(this._posts, post.id, true)
      this.markDiscussionVisited()
      this.setState({
        localLastReadPostId: post.id,
        lastSeenPostId: post.id,
        posts: [...this._posts],
      })
      if (Platform.OS === 'android') {
        ToastAndroid.showWithGravity(t('lastReadSet'), ToastAndroid.SHORT, ToastAndroid.BOTTOM)
      } else {
        showNotificationBanner({
          title: t('lastReadSet'),
        })
      }
    } else {
      const topId = (this._posts || []).find(p => !p?.isClubStart)?.id
      if (topId) {
        this._lastSeenPostId = topId
        this._sessionInitialLastSeenPostId = topId
        applyUnreadFlags(this._posts, topId, true)
      }
      this.markDiscussionVisited()
      this.setState({
        localLastReadPostId: undefined,
        posts: [...this._posts],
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
    this.setState({ isBooked: newIsBooked, isFetching: true, fetchProgress: emptyFetchProgress() })
    await this.nyx?.api.bookmarkDiscussion(this.props.id, newIsBooked, categoryId)
    this.markDiscussionVisited()
    this.setState({ isFetching: false, isCategoryPickerVisible: false })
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
    this.setState({ isFetching: true, fetchProgress: emptyFetchProgress() })
    const res = await this.nyx?.api.getDiscussion(`${discussionId}/id/${postId}/replies`) // todo replies endpoint for proper type check
    const replies = getDistinctPosts(Array.isArray(res) ? res : [], [])
    const posts = parsePostsContent(replies)
    this._posts = posts
    this.setState({ posts, isFetching: false })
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

    if (isLlmAssistantAvailable({ ...(this.context?.config || this.config), ...getLlmCredentials() })) {
      actions.push({
        key: 'llm',
        icon: 'chip',
        label: t('llm.tabAssistant') || 'Asistent',
        onPress: () =>
          this.props.navigation.push('llm', {
            discussionId: this.state.discussionId ? this.state.discussionId : this.props.id,
            discussionTitle: this.state.title,
            posts: this._posts?.length ? this._posts : this.state.posts,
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
    const isListing = this.state.isListing || isListingDiscussion(this.state.title, this.state.posts)
    const listData = this.state.isHeaderVisible ? this.state.header : this.state.posts
    const listEmpty = !listData?.length
    const loadSteps = this.state.fetchProgress?.steps || []
    const progressMode = resolveFetchProgressMode(this.context?.config, listEmpty ? 'enter' : 'more')
    const showProgress = progressMode !== 'off' && this.state.isFetching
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
              progress={this.state.fetchProgress}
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
              refreshing={this.state.isFetching && !showProgress}
              onRefresh={() => this.loadDiscussionTop()}
              colors={[theme.colors.primary, theme.colors.secondary, theme.colors.tertiary]}
              enabled={!this.state.isFetching && !loadActive}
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
                progress={this.state.fetchProgress}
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
            this.state.isFetching && !listEmpty && !showProgress ? (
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
