import React, { Component } from 'react'
import { Linking, View } from 'react-native'
import { Text, TouchableRipple } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import {
  AdvertisementComponent,
  CodeBlockComponent,
  EventRowComponent,
  DiceComponent,
  PollComponent,
  PostHeaderComponent,
  PostHeaderSwipeableComponent,
  ImageComponent,
  SpoilerComponent,
  TextComponent,
  VideoYoutubeComponent,
  VideoTagComponent,
  DiscussionRequestComponent,
  SearchHighlight,
} from '../component'
import { MarkdownViewComponent } from './MarkdownViewComponent'
import {
  discussionRequestFromPost,
  eventFromPost,
  Nyx,
  TOKEN,
  isPlaceholderImageSize,
  useTheme,
  type Theme,
  pollIsClosed,
  promptTextFile,
  searchMatchRanges,
  isPostInCustomReminders,
  subscribeCustomReminders,
} from '../lib'
import { postCanFormatMarkdown, splitPostFlow } from '../lib/postMarkdown'
import { useAppSelector } from '../store/hooks'
import { selectSettings, selectTextSelectionEnabled } from '../store/settings'
import { postBodyStyles } from './postBodyStyles'

type Props = {
  post: any
  nyx: Nyx
  isReply?: boolean
  isUnread?: boolean
  isLocalLastRead?: boolean
  isHeaderInteractive?: boolean
  isHeaderPressable?: boolean
  headerSwipeable?: boolean
  onBodyPress?: Function
  searchQuery?: string
  mailMode?: boolean
  onHeaderPress?: Function
  onHeaderSwipe?: Function
  onDiscussionDetailShow: Function
  onRepliesShow?: Function
  onReply?: Function
  onImage: Function
  onDelete?: Function
  onPostRated?: Function
  onReminder?: Function
  onSetLastRead?: Function
  onDiceRoll?: Function
  onPollVote?: Function
  onPostHeight?: (postId: number | string, height: number) => void
}
type State = {
  isFetching: boolean
  ratings: any
  markdownRaw: boolean
  isCustomReminded: boolean
  reminderOverride?: { post: Props['post']; reminder: boolean }
}
type PostContentProps = Props & {
  theme: Theme
  textSelectionEnabled: boolean
  markdownEnabled: boolean
  swipeableHeaderEnabled: boolean
}

export function PostComponent(props: Props) {
  const theme = useTheme()
  const textSelectionEnabled = useAppSelector(selectTextSelectionEnabled)
  const markdownEnabled = useAppSelector(state => selectSettings(state).isPostMarkdownEnabled !== false)
  const swipeableHeaderEnabled = useAppSelector(state => selectSettings(state).isSwipeablePostHeader)
  return <PostContent {...props} {...{ theme, textSelectionEnabled, markdownEnabled, swipeableHeaderEnabled }} />
}

class PostContent extends Component<PostContentProps> {
  state: Readonly<State>
  unsubscribeCustomReminders?: () => void
  constructor(props) {
    super(props)
    this.state = {
      isFetching: false,
      ratings: {},
      markdownRaw: false,
      isCustomReminded: isPostInCustomReminders(props.post?.id),
    }
  }

  componentDidMount() {
    this.unsubscribeCustomReminders = subscribeCustomReminders(() => {
      const isCustomReminded = isPostInCustomReminders(this.props.post?.id)
      if (isCustomReminded !== this.state.isCustomReminded) {
        this.setState({ isCustomReminded })
      }
    })
  }

  componentWillUnmount() {
    if (this.unsubscribeCustomReminders) {
      this.unsubscribeCustomReminders()
    }
  }

  componentDidUpdate(prevProps) {
    if (prevProps.post?.id !== this.props.post?.id) {
      if (this.state.markdownRaw) {
        this.setState({ markdownRaw: false })
      }
      const isCustomReminded = isPostInCustomReminders(this.props.post?.id)
      if (isCustomReminded !== this.state.isCustomReminded) {
        this.setState({ isCustomReminded })
      }
    }
  }

  shouldComponentUpdate(nextProps: PostContentProps, nextState: State) {
    return (
      this.props.isLocalLastRead !== nextProps.isLocalLastRead ||
      this.props.isUnread !== nextProps.isUnread ||
      this.props.post.rating !== nextProps.post.rating ||
      this.props.post.reminder !== nextProps.post.reminder ||
      this.state.isCustomReminded !== nextState.isCustomReminded ||
      this.state.reminderOverride !== nextState.reminderOverride ||
      this.props.post.id !== nextProps.post.id ||
      this.props.post.content !== nextProps.post.content ||
      this.props.post.content_raw !== nextProps.post.content_raw ||
      this.props.post.parsed?.height !== nextProps.post.parsed?.height ||
      this.state.markdownRaw !== nextState.markdownRaw ||
      this.props.post.parsed?.layoutEpoch !== nextProps.post.parsed?.layoutEpoch ||
      this.props.post.parsed?.images?.some(
        (img, i) =>
          img.skipDownload !== nextProps.post.parsed?.images?.[i]?.skipDownload ||
          img.revealed !== nextProps.post.parsed?.images?.[i]?.revealed ||
          img.cached !== nextProps.post.parsed?.images?.[i]?.cached ||
          img.width !== nextProps.post.parsed?.images?.[i]?.width ||
          img.height !== nextProps.post.parsed?.images?.[i]?.height ||
          img.byteLength !== nextProps.post.parsed?.images?.[i]?.byteLength,
      ) ||
      this.props.theme !== nextProps.theme ||
      this.props.textSelectionEnabled !== nextProps.textSelectionEnabled ||
      this.props.markdownEnabled !== nextProps.markdownEnabled ||
      this.props.swipeableHeaderEnabled !== nextProps.swipeableHeaderEnabled
    )
  }

  renderReply(reply) {
    return (
      <TextComponent
        key={reply.id}
        isPressable={true}
        isReply={true}
        onPress={() => (reply ? this.props.onDiscussionDetailShow(reply.discussionId, reply.postId) : null)}
      >
        {`${reply.text}${reply.text?.endsWith(']') || reply.text?.startsWith('#') ? ' ' : ': '}`}
      </TextComponent>
    )
  }

  renderLink(link) {
    return (
      <TextComponent
        key={link.id}
        isPressable={true}
        onPress={() => {
          const absoluteUrl = link.url?.startsWith('/') ? `https://nyx.cz${link.url}` : link.url
          const api = this.props.nyx?.api
          if (api && promptTextFile(absoluteUrl, link.text, api)) {
            return
          }
          Linking.openURL(link.url).catch(() => {
            if (link.url.startsWith('/discussion/')) {
              const parts = link.url.split('/')
              this.props.onDiscussionDetailShow(parts[2], parts.length > 3 ? parts[4] : null)
            } else if (link.url.startsWith('/')) {
              Linking.openURL(`https://nyx.cz${link.url}`)
            } else {
              console.warn('failed to open ', link.url, link)
            }
          })
        }}
      >
        {`${link.text} `}
      </TextComponent>
    )
  }

  renderSpoiler({ id, text }) {
    return <SpoilerComponent key={id} text={text} />
  }

  renderImage(img) {
    // Poll images are drawn inside PollComponent. They still sit on parsed.images so layout can size them.
    if (!img?.src || this.props.post?.content_raw?.type === 'dice' || this.props.post?.content_raw?.type === 'poll') {
      return
    }
    let w = this.props.theme.metrics.screen.width - 2 * this.props.theme.metrics.blocks.large
    // if (img.width > 0 && img.width < w) {
    //   w = img.width // todo cant do this while prefetching thumbnail sizes
    // }
    if (!img.src.includes('img.youtube.com')) {
      const isPlaceholder = !!img.skipDownload && !img.revealed && !img.cached
      const hasMeasuredSize =
        img.width > 0 && img.height > 0 && !isPlaceholder && !isPlaceholderImageSize(img)
      return (
        <ImageComponent
          key={`${img.id}-${isPlaceholder ? 'ph' : 'img'}`}
          src={img.src}
          width={w}
          height={hasMeasuredSize ? img.height * (w / img.width) : isPlaceholder ? w * (2 / 3) : undefined}
          useExactSize={hasMeasuredSize}
          skipDownload={isPlaceholder}
          byteLength={img.byteLength}
          onPress={() => this.props.onImage(img)}
        />
      )
    }
  }

  renderCodeBlock(codeBlock) {
    return <CodeBlockComponent key={codeBlock.id} html={codeBlock.raw} height={codeBlock.height} />
  }

  renderYtBlock(ytBlock, images) {
    const img = images.filter(i => i.src.includes(ytBlock.videoId))[0]
    return (
      <VideoYoutubeComponent
        key={ytBlock.id}
        videoId={ytBlock.videoId}
        videoLink={ytBlock.link}
        previewSrc={img && img.src}
      />
    )
  }

  renderVideoBlock(video) {
    return <VideoTagComponent key={video.id} url={video.link} />
  }

  renderTextNode(text: string, isBold?: boolean, isItalic?: boolean, keySuffix?: string | number) {
    if (
      this.props.post?.content_raw?.type === 'dice' ||
      this.props.post?.content_raw?.type === 'poll' ||
      !text ||
      (text && (text.length === 0 || text === ' '))
    ) {
      return
    }
    const key =
      keySuffix != null
        ? `tn_${keySuffix}`
        : `tn_${isBold ? 'b' : ''}_${isItalic ? 'i' : ''}_${text.length}_${text.slice(0, 16)}`
    const shown = `${text.startsWith(': ') ? text.substring(2) : text}${text.endsWith('\n') ? '' : ' '}`
    const query = this.props.searchQuery
    if (isItalic && query && searchMatchRanges(shown, query).length > 0) {
      const { colors, metrics } = this.props.theme
      return (
        <Text key={key} onPress={() => (typeof this.props.onBodyPress === 'function' ? this.props.onBodyPress() : null)}>
          <SearchHighlight
            text={shown}
            query={query}
            emphasized
            style={[postBodyStyles.italicText, { color: colors.text, fontSize: metrics.fontSizes.p }]}
          />
        </Text>
      )
    }
    return (
      <TextComponent key={key} isBold={isBold} isItalic={isItalic} onPlainPress={this.props.onBodyPress}>
        {shown}
      </TextComponent>
    )
  }

  renderDice() {
    const { post } = this.props
    return (
      <DiceComponent
        label={post?.content_raw?.data?.reason}
        count={post?.content_raw?.data?.dice_count}
        sides={post?.content_raw?.data?.dice_sides}
        rolls={post?.content_raw?.data?.rolls}
        canRoll={!post?.content_raw?.data?.computed_values?.user_did_roll}
        onRoll={() => this.rollDice()}
      />
    )
  }

  renderPoll() {
    const { post } = this.props
    return (
      <PollComponent
        label={post?.content_raw?.data?.question}
        instructions={post?.content_raw?.data?.instructions}
        answers={post?.content_raw?.data?.answers}
        totalRespondents={post?.content_raw?.data?.computed_values?.total_respondents}
        totalVotes={post?.content_raw?.data?.computed_values?.total_votes}
        allowedAnswers={post?.content_raw?.data?.allowed_votes}
        votes={post?.content_raw?.data?.votes}
        canVote={!post?.content_raw?.data?.computed_values?.user_did_vote}
        ended={pollIsClosed(post?.content_raw?.data)}
        images={post?.parsed?.images}
        nyx={this.props.nyx}
        onImage={(image, list) => this.props.onImage(image, list)}
        onOpenPost={(discussionId, postId) => this.props.onDiscussionDetailShow(discussionId, postId)}
        onVote={answer => this.voteInPoll(answer)}
      />
    )
  }

  async rollDice() {
    let res: any
    if (this.props.post.location === 'header' || this.props.post.location === 'home') {
      res = await this.props.nyx.api.rollDiceInHeader(this.props.post.discussion_id, this.props.post.id)
    } else {
      res = await this.props.nyx.api.rollDice(this.props.post.discussion_id, this.props.post.id)
    }
    typeof this.props.onDiceRoll === 'function' ? this.props.onDiceRoll(res) : null
  }

  async voteInPoll(answers) {
    let res: any
    if (this.props.post.location === 'header' || this.props.post.location === 'home') {
      res = await this.props.nyx.api.voteInHeaderPoll(this.props.post.discussion_id, this.props.post.id, answers)
    } else {
      res = await this.props.nyx.api.voteInPoll(this.props.post.discussion_id, this.props.post.id, answers)
    }
    typeof this.props.onPollVote === 'function' ? this.props.onPollVote(res) : null
  }

  renderAdvertisement() {
    const { action, title, location, price, updated } = this.props.post.parsed.advertisement
    const { post } = this.props
    const images =
      post.content_raw?.data?.photo_ids?.length > 0 &&
      post.content_raw?.data?.photo_ids.map((p, idx) => ({ id: `ad_img_${post?.id || ''}_${idx}`, url: `https://nyx.cz${p}` }))
    const key = `ad_${post?.id || 'ad'}`
    return (
      <AdvertisementComponent
        key={key}
        action={action}
        title={title}
        summary={post.content_raw?.data?.summary}
        repliesCount={post.content_raw?.data?.posts_count}
        images={images}
        location={location}
        price={price}
        updated={updated}
        isActive={post.content_raw?.data?.state === 'active'}
        onPress={() => this.props.onDiscussionDetailShow(post.content_raw?.data?.discussion_id)}
        onImage={img => this.props.onImage(img, images)}
      />
    )
  }

  renderDiscussionRequest() {
    const request = discussionRequestFromPost(this.props.post)
    if (!request) {
      return null
    }
    return (
      <DiscussionRequestComponent
        request={request}
        onVote={against => this.voteDiscussionRequest(against)}
        onOpenDiscussion={id => this.props.onDiscussionDetailShow(id)}
      />
    )
  }

  async voteDiscussionRequest(against: boolean) {
    const res = await this.props.nyx.api.voteDiscussionRequest(
      this.props.post.discussion_id,
      this.props.post.id,
      against,
    )
    if (res && !res.error && typeof this.props.onPollVote === 'function') {
      this.props.onPollVote(res)
    }
    return res
  }

  renderEvent() {
    const event = eventFromPost(this.props.post)
    if (!event) {
      return null
    }
    return (
      <EventRowComponent
        event={event}
        onPress={() => this.props.onDiscussionDetailShow(event.discussion_id)}
      />
    )
  }

  renderFlowSegment(segment, images, codeBlocks, spoilers, ytBlocks, videos) {
    if (segment.type === 'markdown') {
      return (
        <MarkdownViewComponent
          key={`md-${segment.text.slice(0, 24)}`}
          content={segment.text}
          nyx={this.props.nyx}
          selectable={this.props.textSelectionEnabled}
          query={this.props.searchQuery}
          onPlainPress={this.plainPress()}
          onNavigateToPost={(discussionId, postId) => this.props.onDiscussionDetailShow(discussionId, postId)}
        />
      )
    }
    if (segment.type === 'code' && codeBlocks[segment.index]) {
      return this.renderCodeBlock(codeBlocks[segment.index])
    }
    if (segment.type === 'image' && images[segment.index]) {
      return this.renderImage(images[segment.index])
    }
    if (segment.type === 'video' && videos[segment.index]) {
      return this.renderVideoBlock(videos[segment.index])
    }
    if (segment.type === 'embed' && ytBlocks[segment.index]) {
      return this.renderYtBlock(ytBlocks[segment.index], images)
    }
    if (segment.type === 'spoiler' && spoilers[segment.index]) {
      return this.renderSpoiler(spoilers[segment.index])
    }
    return null
  }

  plainPress() {
    const onBodyPress = this.props.onBodyPress
    return typeof onBodyPress === 'function' ? () => onBodyPress() : undefined
  }

  renderMarkdownToggle(colors) {
    const formatted = !this.state.markdownRaw
    return (
      <TouchableRipple
        onPress={() => this.setState({ markdownRaw: formatted })}
        rippleColor={colors.ripple}
        style={[postBodyStyles.formatToggle, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Icon name={formatted ? 'code' : 'file-text'} size={16} color={colors.text} />
      </TouchableRipple>
    )
  }

  handleReminder = (post, isReminder) => {
    if (this.props.onReminder) {
      this.props.onReminder(post, isReminder)
    } else if (post.reminder === isReminder) {
      this.setState({ reminderOverride: { post: this.props.post, reminder: isReminder } })
    }
  }

  render() {
    const reportPostHeight = this.props.onPostHeight
      ? event => {
          const height = event.nativeEvent.layout.height
          if (this.props.post?.id != null && height > 0) {
            this.props.onPostHeight?.(this.props.post.id, height)
          }
        }
      : undefined
    if (this.props.post?.content_raw?.type === 'event') {
      const eventRow = this.renderEvent()
      if (eventRow) {
        return reportPostHeight ? <View onLayout={reportPostHeight}>{eventRow}</View> : eventRow
      }
    }
    if (!this.props.post.parsed) {
      return (
        <View>
          <Text>error: not parsed</Text>
        </View>
      )
    }
    const { post: original } = this.props
    const override = this.state.reminderOverride
    const post = override && override.post === original ? { ...original, reminder: override.reminder } : original
    const { contentParts, links, replies, images, codeBlocks, textsBold, textsItalic, ytBlocks, spoilers, videos } =
      post.parsed
    const { colors } = this.props.theme
    const isTextType = part =>
      part.startsWith(TOKEN.REPLY) ||
      part.startsWith(TOKEN.LINK) ||
      part.startsWith(TOKEN.SPOILER) ||
      part.startsWith(TOKEN.CODE) ||
      part.startsWith(TOKEN.TEXT_BOLD) ||
      part.startsWith(TOKEN.TEXT_ITALIC) ||
      (part?.length > 0 && !part.startsWith('###'))
    type ParentBlock = { isText: boolean; blocks: string[] }
    const blocks: ParentBlock[] = []
    const tmpBlock: ParentBlock = { isText: true, blocks: [] }
    if (contentParts && contentParts.length > 0) {
      contentParts.forEach((part, i) => {
        if (isTextType(part)) {
          tmpBlock.isText = true
          tmpBlock.blocks.push(part)
          if (!(contentParts.length > i + 1 && isTextType(contentParts[i + 1]))) {
            blocks.push({ ...tmpBlock })
            tmpBlock.blocks = []
          }
        } else {
          tmpBlock.isText = false
          tmpBlock.blocks.push(part)
          if (!(contentParts.length > i + 1 && !isTextType(contentParts[i + 1]))) {
            blocks.push({ ...tmpBlock })
            tmpBlock.blocks = []
          }
        }
      })
    }
    const isMarkdownPost = postCanFormatMarkdown(post)
    const formatMarkdown = this.props.markdownEnabled && isMarkdownPost
    const showFormatted = formatMarkdown && !this.state.markdownRaw
    const hasImages = images?.length > 0
    const useNaturalHeight = hasImages || isMarkdownPost
    return (
      <View
        onLayout={reportPostHeight}
        style={{
          // Images and markdown posts (formatted or raw) size to their rendered content so they can grow or shrink.
          minHeight: useNaturalHeight ? undefined : post.parsed.height,
          paddingBottom:
            hasImages || showFormatted ? undefined : useNaturalHeight || !(post.parsed.height > 0) ? 10 : undefined,
          backgroundColor: colors.background,
          // borderWidth: post?.parsed?.height > 0 && post?.parsed?.height !== 300 ? 1 : 0,
        }}
      >
        {this.props.swipeableHeaderEnabled || this.props.headerSwipeable || !this.props.isHeaderInteractive ? (
          <PostHeaderSwipeableComponent
            post={post}
            nyx={this.props.nyx}
            theme={this.props.theme}
            isReply={!!this.props.isReply}
            isUnread={!!this.props.isUnread}
            isInteractive={!!this.props.isHeaderInteractive || !!this.props.headerSwipeable}
            isPressable={!!this.props.isHeaderPressable}
            mailMode={!!this.props.mailMode}
            onPress={(discussionId, postId) =>
              typeof this.props.onHeaderPress === 'function' ? this.props.onHeaderPress(discussionId, postId) : null
            }
            onReply={(discussionId, postId, username) =>
              typeof this.props.onReply === 'function' ? this.props.onReply(discussionId, postId, username) : null
            }
            onRepliesShow={(discussionId, postId) =>
              typeof this.props.onRepliesShow === 'function' ? this.props.onRepliesShow(discussionId, postId) : null
            }
            onDelete={postId => (typeof this.props.onDelete === 'function' ? this.props.onDelete(postId) : null)}
            onPostRated={updatedPost =>
              typeof this.props.onPostRated === 'function' ? this.props.onPostRated(updatedPost) : null
            }
            onReminder={this.handleReminder}
            isLocalLastRead={!!this.props.isLocalLastRead}
            isCustomReminded={this.state.isCustomReminded}
            onSetLastRead={p => (typeof this.props.onSetLastRead === 'function' ? this.props.onSetLastRead(p) : null)}
            onSwipe={isSwiping =>
              typeof this.props.onHeaderSwipe === 'function' ? this.props.onHeaderSwipe(isSwiping) : null
            }
          />
        ) : (
          <PostHeaderComponent
            post={post}
            nyx={this.props.nyx}
            theme={this.props.theme}
            isReply={!!this.props.isReply}
            isUnread={!!this.props.isUnread}
            isInteractive={!!this.props.isHeaderInteractive}
            isLocalLastRead={!!this.props.isLocalLastRead}
            isCustomReminded={this.state.isCustomReminded}
            mailMode={!!this.props.mailMode}
            onSetLastRead={p => (typeof this.props.onSetLastRead === 'function' ? this.props.onSetLastRead(p) : null)}
            onReply={(discussionId, postId, username) =>
              typeof this.props.onReply === 'function' ? this.props.onReply(discussionId, postId, username) : null
            }
            onRepliesShow={(discussionId, postId) =>
              typeof this.props.onRepliesShow === 'function' ? this.props.onRepliesShow(discussionId, postId) : null
            }
            onDelete={postId => (typeof this.props.onDelete === 'function' ? this.props.onDelete(postId) : null)}
            onPostRated={updatedPost =>
              typeof this.props.onPostRated === 'function' ? this.props.onPostRated(updatedPost) : null
            }
            onReminder={this.handleReminder}
          />
        )}
        <View style={postBodyStyles.headerGap} />
        <View style={postBodyStyles.body}>
        {showFormatted ? (
          <View style={postBodyStyles.markdownBody}>
            {splitPostFlow(post.content).map((segment, index) => (
              <View
                key={`${segment.type}-${index}`}
                style={segment.type === 'markdown' ? postBodyStyles.markdownText : undefined}
              >
                {this.renderFlowSegment(segment, images, codeBlocks, spoilers, ytBlocks, videos)}
              </View>
            ))}
          </View>
        ) : post?.content_raw?.type !== 'advertisement' &&
          blocks.length > 0 &&
          blocks.map((block, blockIndex) => {
            if (block.isText) {
              return (
                <Text
                  selectable={this.props.textSelectionEnabled}
                  style={[postBodyStyles.plainText, formatMarkdown && postBodyStyles.plainTextWithToggle]}
                  key={`tblk_${post?.id || ''}_${blockIndex}`}>
                  {block.blocks.map((part, partIndex) => {
                    if (part.startsWith(TOKEN.REPLY)) {
                      const reply = replies.filter(l => l.id === part.replace(TOKEN.REPLY, ''))[0]
                      return this.renderReply(reply)
                    } else if (part.startsWith(TOKEN.LINK)) {
                      const link = links.filter(l => l.id === part.replace(TOKEN.LINK, ''))[0]
                      return this.renderLink(link)
                    } else if (part.startsWith(TOKEN.SPOILER)) {
                      const spoiler = spoilers.filter(s => s.id === part.replace(TOKEN.SPOILER, ''))[0]
                      return this.renderSpoiler(spoiler)
                    } else if (part.startsWith(TOKEN.CODE)) {
                      const codeBlock = codeBlocks.filter(c => c.id === part.replace(TOKEN.CODE, ''))[0]
                      return this.renderCodeBlock(codeBlock)
                    } else if (part.startsWith(TOKEN.TEXT_BOLD)) {
                      const textBold = textsBold.filter(c => c.id === part.replace(TOKEN.TEXT_BOLD, ''))[0]
                      return this.renderTextNode(textBold?.text, true, false, `b_${partIndex}`)
                    } else if (part.startsWith(TOKEN.TEXT_ITALIC)) {
                      const textItalic = textsItalic.filter(c => c.id === part.replace(TOKEN.TEXT_ITALIC, ''))[0]
                      return this.renderTextNode(textItalic?.text, false, true, `i_${partIndex}`)
                    } else if (part?.length > 0 && !part.startsWith('###')) {
                      return this.renderTextNode(part, false, false, `p_${partIndex}`)
                    }
                  })}
                </Text>
              )
            } else {
              return (
                <View
                  style={postBodyStyles.mediaBlock}
                  key={`vblk_${post?.id || ''}_${blockIndex}`}>
                  {block.blocks.map(part => {
                    if (part.startsWith(TOKEN.IMG)) {
                      const img = images.filter(i => i.id === part.replace(TOKEN.IMG, ''))[0]
                      return this.renderImage(img)
                    } else if (part.startsWith(TOKEN.YT)) {
                      const ytBlock = ytBlocks.filter(c => c.id === part.replace(TOKEN.YT, ''))[0]
                      return this.renderYtBlock(ytBlock, images)
                    } else if (part.startsWith(TOKEN.VIDEO)) {
                      const video = videos.filter(c => c.id === part.replace(TOKEN.VIDEO, ''))[0]
                      return this.renderVideoBlock(video)
                    }
                  })}
                </View>
              )
            }
          })}
        {formatMarkdown ? this.renderMarkdownToggle(colors) : null}
        </View>
        {post?.content_raw?.type === 'advertisement' && post?.parsed?.advertisement && this.renderAdvertisement()}
        {post?.content_raw?.type === 'discussion_request' &&
          post?.parsed?.discussionRequest &&
          this.renderDiscussionRequest()}
        {post?.content_raw?.type === 'dice' && this.renderDice()}
        {post?.content_raw?.type === 'poll' && this.renderPoll()}
      </View>
    )
  }
}
