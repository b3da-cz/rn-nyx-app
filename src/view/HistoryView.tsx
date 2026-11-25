import React from 'react'
import { ScrollView, RefreshControl, View, LayoutAnimation } from 'react-native'
import { DiscussionRowComponent } from '../component'
import {
  applyLocalLastReadToDiscussions,
  filterDiscussions,
  hasAnyLocalLastRead,
  hydrateLocalLastRead,
  LayoutAnimConf,
  readDiscussionListCache,
  recountDiscussionList,
  rememberHistoryOnList,
  updateDiscussionListCache,
  Theme,
} from '../lib'
import { BaseDiscussionListView } from './BaseDiscussionListView'

type Props = {
  navigation: any
  onDetailShow: Function
}
type State = {
  discussions: any[]
  isShowingRead: boolean
  isFetching: boolean
  theme?: Theme
}
export class HistoryView extends BaseDiscussionListView<Props> {
  state: Readonly<State>
  rawDiscussions: any[] = []
  constructor(props) {
    super(props)
    this.state = {
      discussions: [],
      isShowingRead: true,
      isFetching: false,
    }
  }

  init() {
    super.init()
    const configShowingRead = this.appContext?.config?.isShowingReadOnLists
    if (typeof configShowingRead === 'boolean') {
      this.setState({ isShowingRead: configShowingRead })
    }
  }

  cacheOn() {
    return this.appContext?.config?.isDiscussionCacheEnabled !== false
  }

  showDiscussions(discussions, isAnimated = false) {
    this.rawDiscussions = discussions || []
    if (isAnimated) {
      LayoutAnimation.configureNext(LayoutAnimConf.easeInEaseOut)
    }
    const withLocal = applyLocalLastReadToDiscussions(
      filterDiscussions(recountDiscussionList(discussions || []), this.filters),
      this.appContext?.config,
    )
    const configShowingRead = this.appContext?.config?.isShowingReadOnLists
    const showingRead = typeof configShowingRead === 'boolean' ? configShowingRead : this.state.isShowingRead
    this.setState({
      discussions: showingRead
        ? withLocal
        : withLocal.filter(d => (d.unreadPostCount ?? 0) > 0 || (d.localUnreadCount ?? 0) > 0),
      isFetching: false,
    })
  }

  async saveHistory(discussions) {
    if (!this.cacheOn()) {
      return
    }
    await updateDiscussionListCache(list => rememberHistoryOnList(list, discussions, this.state.isShowingRead))
  }

  async cachedHistory() {
    if (!this.cacheOn()) {
      return null
    }
    const list = await readDiscussionListCache()
    return list.history
  }

  hasData(): boolean {
    return Array.isArray(this.state.discussions) && this.state.discussions.length > 0
  }

  handleDiscussionPress = (id: any, lastSeenPostId?: any) => {
    this.showDiscussion(id, lastSeenPostId)
  }

  handleDiscussionLongPress = (id: any) => {
    this.showDiscussionStats(id)
  }

  async getList(isAnimated = false, force = false) {
    await hydrateLocalLastRead().catch(() => {})
    const configShowingRead = this.appContext?.config?.isShowingReadOnLists
    const showingRead = typeof configShowingRead === 'boolean' ? configShowingRead : this.state.isShowingRead
    if (showingRead !== this.state.isShowingRead) {
      this.setState({ isShowingRead: showingRead })
    }
    const hasData = this.hasData()
    if (!hasData || force) {
      this.setState({ isFetching: true })
    }
    const fetchRead = showingRead || hasAnyLocalLastRead(this.appContext?.config)
    this.nyx?.holdErrors()
    let servedFromCache = false
    try {
      let res
      try {
        res = await this.nyx?.api.getHistory(fetchRead)
      } catch (e) {
        res = null
      }
      if (this.isUnmounted) {
        return
      }
      if (!res?.error && Array.isArray(res?.discussions)) {
        this.lastFetchAt = Date.now()
        this.showDiscussions(res.discussions, isAnimated)
        if (res.discussions.length > 0 || showingRead) {
          this.saveHistory(res.discussions).catch(e => console.warn(e))
        }
        return
      }
      if (this.rawDiscussions?.length) {
        this.showDiscussions(this.rawDiscussions, isAnimated)
        servedFromCache = true
        return
      }
      const cached = await this.cachedHistory()
      if (cached?.discussions?.length) {
        this.lastFetchAt = Date.now()
        this.showDiscussions(cached.discussions, isAnimated)
        servedFromCache = true
        return
      }
      if (this.state.discussions?.length) {
        const withLocal = applyLocalLastReadToDiscussions(this.state.discussions, this.appContext?.config)
        this.setState({
          discussions: showingRead
            ? withLocal
            : withLocal.filter(d => (d.unreadPostCount ?? 0) > 0 || (d.localUnreadCount ?? 0) > 0),
          isFetching: false,
        })
        servedFromCache = true
        return
      }
      this.setState({ isFetching: false })
    } finally {
      this.nyx?.releaseErrors(servedFromCache)
    }
  }

  render() {
    const theme = this.appContext?.theme || this.state.theme
    if (!theme) {
      return null
    }
    return (
      <View style={{ backgroundColor: theme.colors.background, height: '100%' }}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          style={{ backgroundColor: theme.colors.background, height: '100%' }}
          refreshControl={<RefreshControl refreshing={this.state.isFetching} onRefresh={() => this.getList(false, true)} />}>
          <View>
            {this.state.discussions?.length > 0 &&
              this.state.discussions.map(d => (
                <DiscussionRowComponent
                  key={d.discussion_id}
                  discussion={d}
                  onPress={this.handleDiscussionPress}
                  onLongPress={this.handleDiscussionLongPress}
                />
              ))}
          </View>
        </ScrollView>
        {this.renderFAB()}
      </View>
    )
  }
}
