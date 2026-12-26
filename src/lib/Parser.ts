import { Bugfender } from '@bugfender/rn-bugfender'
import he from 'he'
import { parse } from 'node-html-parser'
import { applyCachedLayouts } from './discussionCache'
import { attachPollMedia } from './poll'
import { FetchProgressEvent } from './fetchProgress'
import { applyImageDownloadPolicy, assignPostOffsets, getBlockSizes, postsNeedingLayout } from './LayoutHelper'
import { isInlinePlayableVideo, uniqueVideoTags } from './compose'
import { generateUuidV4, getDistinctPosts } from './Util'

export const TOKEN = {
  // meh todo
  SPLIT: '//######//',
  SPOILER: '###S#',
  TEXT_BOLD: '###TB#',
  TEXT_ITALIC: '###TI#',
  REPLY: '###R#',
  LINK: '###L#',
  IMG: '###I#',
  CODE: '###C#',
  YT: '###Y#',
  VIDEO: '###V#',
}

const formatAdvertisementDate = (value?: string | null) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || '').trim())
  return match ? `${Number(match[3])}.${Number(match[2])}.${match[1]}` : String(value || '').trim()
}

const advertisementActionLabel = (adType?: string | null) => {
  if (adType === 'offer') {
    return 'nabízím'
  }
  if (adType === 'need') {
    return 'sháním'
  }
  return adType ? String(adType) : ''
}

export class Parser {
  contentRaw: string
  rawContent: any
  contentTemplate: string
  contentParts: string[]
  clearText: string
  clearTextWithUrls: string
  type: string
  isParsed: boolean
  isTokenized: boolean
  html: HTMLElement | any
  advertisement: any
  discussionRequest: any
  spoilers: any[] = []
  replies: any[] = []
  links: any[] = []
  images: any[] = []
  codeBlocks: any[] = []
  textsBold: any[] = []
  textsItalic: any[] = []
  ytBlocks: any[] = []
  videos: any[] = []
  videosToDelete: any[] = []
  ytBlocksToDelete: any[] = []
  pcBlocksToDelete: any[] = []
  constructor(htmlString: string, postType = 'text', rawContent?: any) {
    // undefined type === users own text posts
    this.contentRaw = htmlString || ''
    this.rawContent = rawContent
    this.contentTemplate = ''
    this.contentParts = []
    this.clearText = ''
    this.clearTextWithUrls = ''
    this.type = postType
    this.isParsed = false
    this.isTokenized = false
    this.html = parse(`<div>${this.contentRaw}</div>`)
  }

  parse() {
    if (this.type === 'dice' || this.type === 'poll') {
      return {}
    }
    if (this.type === 'event') {
      return {
        advertisement: null,
        contentParts: [],
        discussionRequest: null,
        spoilers: [],
        replies: [],
        links: [],
        images: [],
        codeBlocks: [],
        textsBold: [],
        textsItalic: [],
        ytBlocks: [],
        videos: [],
        clearText: '',
        clearTextWithUrls: '',
        height: null,
        offset: null,
      }
    }
    if (this.type === 'advertisement') {
      this.parseAdvertisement()
    }
    if (this.type === 'discussion_request') {
      this.parseDiscussionRequest()
    }
    if (!this.isParsed) {
      this.getBlocksFromHtml()
    }
    if (!this.isTokenized) {
      this.tokenizeContent()
    }
    return {
      advertisement: this.advertisement,
      contentParts: this.contentParts,
      discussionRequest: this.discussionRequest,
      spoilers: this.spoilers,
      replies: this.replies,
      links: this.links,
      images: this.images.filter(img => !img.src.includes('/images/play')),
      codeBlocks: this.codeBlocks,
      textsBold: this.textsBold,
      textsItalic: this.textsItalic,
      ytBlocks: this.ytBlocks,
      videos: this.videos,
      clearText: this.clearText,
      clearTextWithUrls: this.clearTextWithUrls,
      height: null,
      offset: null,
    }
  }

  getBlocksFromHtml() {
    this.spoilers = this.getSpoilers()
    this.replies = this.getReplies()
    this.links = this.getLinks()
    this.images = this.getImages()
    this.codeBlocks = this.getCodeBlocks()
    this.textsBold = this.getTextBold()
    this.textsItalic = this.getTextItalic()
    this.ytBlocks = this.getVideosYoutube()
    this.videos = this.getVideoTags() || []
    this.ytBlocksToDelete = this.getYtBlocksForCleanup()
    this.pcBlocksToDelete = this.getPCBlocksForCleanup()
    this.isParsed = true
  }

  // node-html-parser normalizes attribute whitespace when serializing nodes, so
  // node.toString() may not appear verbatim in the original content (e.g. nyx
  // emits "<video  width=..." with a double space). Exact replace would then
  // silently drop the element; fall back to a whitespace-tolerant match.
  replaceRaw(content: string, raw: string, replacement: string) {
    if (content.includes(raw)) {
      return content.replace(raw, replacement)
    }
    try {
      const pattern = raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
      return content.replace(new RegExp(pattern), replacement)
    } catch (e) {
      return content
    }
  }

  tokenizeContent() {
    const T = TOKEN
    let content = this.contentRaw
    this.spoilers.forEach(s => (content = this.replaceRaw(content, s.raw, `${T.SPLIT}${T.SPOILER}${s.id}${T.SPLIT}`)))
    this.replies.forEach(l => (content = this.replaceRaw(content, l.raw, `${T.SPLIT}${T.REPLY}${l.id}${T.SPLIT}`)))
    this.images.forEach(i => (content = this.replaceRaw(content, i.raw, `${T.SPLIT}${T.IMG}${i.id}${T.SPLIT}`)))
    this.links.forEach(l => (content = this.replaceRaw(content, l.raw, `${T.SPLIT}${T.LINK}${l.id}${T.SPLIT}`)))
    this.codeBlocks.forEach(c => (content = this.replaceRaw(content, c.raw, `${T.SPLIT}${T.CODE}${c.id}${T.SPLIT}`)))
    this.textsBold.forEach(
      c => (content = this.replaceRaw(content, c.raw, `${T.SPLIT}${T.TEXT_BOLD}${c.id}${T.SPLIT}`)),
    )
    this.textsItalic.forEach(
      c => (content = this.replaceRaw(content, c.raw, `${T.SPLIT}${T.TEXT_ITALIC}${c.id}${T.SPLIT}`)),
    )
    this.ytBlocks.forEach(y => (content = this.replaceRaw(content, y.raw, `${T.SPLIT}${T.YT}${y.id}${T.SPLIT}`)))
    this.videos.forEach(v => (content = this.replaceRaw(content, v.raw, `${T.SPLIT}${T.VIDEO}${v.id}${T.SPLIT}`)))
    this.videosToDelete.forEach(v => (content = this.replaceRaw(content, v.raw, '')))
    this.ytBlocksToDelete.forEach(y => (content = this.replaceRaw(content, y.raw, '')))
    this.pcBlocksToDelete.forEach(p => (content = this.replaceRaw(content, p.raw, '')))
    this.contentParts = content.split(T.SPLIT)
    this.finalizeText()
    this.contentTemplate = content
    this.isTokenized = true
  }

  getSpoilers() {
    return this.html.querySelectorAll('.spoiler').map(s => ({
      id: generateUuidV4(),
      raw: s.toString(),
      text: this.replaceHtmlEntitiesAndTags(s.innerText || ''),
    }))
  }

  getReplies() {
    return [
      ...this.html.querySelectorAll('a[data-discussion-id]').map(a => ({
        id: generateUuidV4(),
        raw: a.toString(),
        text: this.replaceHtmlEntitiesAndTags(a.innerText || ''),
        discussionId: a.getAttribute('data-discussion-id'),
        postId: a.getAttribute('data-id'),
        url: this.fixLink(a.getAttribute('href')),
      })),
      ...this.html
        .querySelectorAll('a')
        .filter(
          a =>
            !a.hasAttribute('data-discussion-id') &&
            a.getAttribute('href') &&
            a.getAttribute('href').startsWith('/discussion'),
        )
        .map(a => ({
          id: generateUuidV4(),
          raw: a.toString(),
          text: this.replaceHtmlEntitiesAndTags(a.innerText || ''),
          discussionId: a.getAttribute('href').split('/')[2],
          postId: a.getAttribute('href').split('/')[4],
          url: this.fixLink(a.getAttribute('href')),
        })),
    ]
  }

  getLinks() {
    return this.html
      .querySelectorAll('a')
      .filter(
        a =>
          !a.hasAttribute('data-discussion-id') &&
          a.getAttribute('href') &&
          !a.getAttribute('href').includes('youtube') &&
          !a.getAttribute('href').includes('youtu.be') &&
          !a.getAttribute('href').startsWith('/discussion'),
      )
      .map(a => ({
        id: generateUuidV4(),
        raw: a.toString(),
        text: this.replaceHtmlEntitiesAndTags(a.innerText || ''),
        url: this.fixLink(a.getAttribute('href')),
      }))
  }

  getImages() {
    return this.html
      .querySelectorAll('img')
      .filter(i => i.hasAttribute('src'))
      .map(i => ({
        id: generateUuidV4(),
        raw: i.toString(),
        src: this.fixLink(i.getAttribute('src')),
        thumb: this.fixLink(i.getAttribute('data-thumb')),
      }))
  }

  getCodeBlocks() {
    return this.html.querySelectorAll('pre').map(p => ({
      id: generateUuidV4(),
      raw: p.toString(),
    }))
  }

  getTextBold() {
    return this.html.querySelectorAll('b, strong').map(t => ({
      id: generateUuidV4(),
      raw: t.toString(),
      text: this.replaceHtmlEntitiesAndTags(t.innerText || ''),
    }))
  }

  getTextItalic() {
    return this.html.querySelectorAll('i, em').map(t => ({
      id: generateUuidV4(),
      raw: t.toString(),
      text: this.replaceHtmlEntitiesAndTags(t.innerText || ''),
    }))
  }

  getVideosYoutube() {
    const ytBlocks = this.html
      .querySelectorAll('a')
      .filter(
        a =>
          a.getAttribute('href') &&
          (a.getAttribute('href').includes('youtube') || a.getAttribute('href').includes('youtu.be')),
      )
      .map(a => {
        const href = a.getAttribute('href')
        // extract the video id from any of the link shapes: www.youtube.com,
        // m.youtube.com, bare youtube.com (watch/shorts/embed/live) and youtu.be
        const idMatch = href.match(
          /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]+)/,
        )
        return {
          id: generateUuidV4(),
          raw: a.toString(),
          text: this.replaceHtmlEntitiesAndTags(a.innerText || ''),
          link: href,
          videoId: idMatch ? idMatch[1] : 'error',
        }
      })
    return ytBlocks
  }

  getVideoTags() {
    const tags = this.html.querySelectorAll('video').map(v => ({
      id: generateUuidV4(),
      raw: v.toString(),
      // nyx-hosted files have relative src; the video WebView renders inline
      // HTML with no base URL, so relative links would silently fail to load
      link: this.fixLink(v.getAttribute('src') ?? v.querySelector('source')?.getAttribute('src')),
    }))
    // An upload is stored as an attachment, and older clients also pasted a
    // <video> into the message. Both point at the same file.
    const { kept, dropped } = uniqueVideoTags(tags)
    // the attachment link stays in the post, so an unplayable file is still reachable
    const unplayable = kept.filter(v => !isInlinePlayableVideo(v.link))
    this.videosToDelete = [...dropped, ...unplayable]
    return kept.filter(v => isInlinePlayableVideo(v.link))
  }

  getYtBlocksForCleanup() {
    return this.html.querySelectorAll('div.embed-wrapper').map(a => ({
      id: generateUuidV4(),
      raw: a.toString(),
      videoId: a.getAttribute('data-embed-type') || a.getAttribute('data-embeded-type'),
    }))
  }

  getPCBlocksForCleanup() {
    // pc, pc-poll, pc-dice
    return this.html.querySelectorAll('div.pc').map(a => ({
      id: generateUuidV4(),
      raw: a.toString(),
    }))
  }

  parseAdvertisement() {
    const data = this.rawContent?.data
    const headerEl = this.html.querySelector('.card-header')
    const badges = headerEl ? headerEl.querySelectorAll('.badge') : []
    const primaryBadge = badges.find(b => !String(b.getAttribute('class') || '').includes('badge-muted')) || badges[0]
    const htmlAction = primaryBadge?.innerText || this.html.querySelector('h3')?.innerText || ''

    let htmlTitle = ''
    if (headerEl) {
      let headerHtml = headerEl.innerHTML || ''
      badges.forEach(b => {
        headerHtml = this.replaceRaw(headerHtml, b.toString(), '')
      })
      htmlTitle = this.replaceHtmlEntitiesAndTags(headerHtml)
    } else {
      htmlTitle = this.replaceHtmlEntitiesAndTags(this.html.querySelector('h2')?.innerText || '')
    }

    const metaEl = this.html.querySelector('.card-meta')
    const metaSpans = metaEl
      ? metaEl
          .querySelectorAll('span')
          .map(s => this.replaceHtmlEntitiesAndTags(s.innerText || ''))
          .filter(Boolean)
      : []
    const datePattern = /^\d{1,2}\.\d{1,2}\.\d{4}\b/
    const htmlMetaLocation =
      metaSpans.length >= 2
        ? metaSpans[0]
        : metaSpans.length === 1 && !datePattern.test(metaSpans[0])
          ? metaSpans[0]
          : ''
    const htmlMetaUpdated =
      metaSpans.length >= 2
        ? metaSpans[metaSpans.length - 1]
        : metaSpans.length === 1 && datePattern.test(metaSpans[0])
          ? metaSpans[0]
          : ''

    const htmlLocation =
      htmlMetaLocation || this.replaceHtmlEntitiesAndTags(this.html.querySelector('div.location')?.innerText || '')
    const htmlPrice = this.replaceHtmlEntitiesAndTags(
      metaEl?.querySelector('b')?.innerText || this.html.querySelector('div.price')?.innerText || '',
    )
    const htmlUpdated = htmlMetaUpdated || this.html.querySelector('div.updated')?.innerText || ''

    const action = advertisementActionLabel(data?.ad_type) || this.replaceHtmlEntitiesAndTags(htmlAction)
    const title = data?.full_name != null ? String(data.full_name).trim() : htmlTitle
    const location = data?.location != null ? String(data.location).trim() : htmlLocation
    const price =
      data?.price != null && data.price !== ''
        ? `${data.price}${data.currency ? ` ${data.currency}` : ''}`
        : htmlPrice
    const updated = data?.refreshed_at ? formatAdvertisementDate(data.refreshed_at) : htmlUpdated.trim()

    this.advertisement = {
      action,
      title,
      location,
      price,
      updated,
    }
    const summary =
      data?.summary != null
        ? String(data.summary).trim()
        : this.replaceHtmlEntitiesAndTags(this.html.querySelector('.card-body')?.innerText || '')
    const photoIds = Array.isArray(data?.photo_ids) ? data.photo_ids : []
    this.images = photoIds.length
      ? photoIds.filter(Boolean).map(p => ({
          id: generateUuidV4(),
          raw: '',
          src: this.fixLink(p),
          thumb: undefined,
        }))
      : this.getImages()
    this.clearText = [action, title, summary, location, price, updated].filter(Boolean).join(' ')
    this.clearTextWithUrls = this.clearText
    this.isParsed = true
    this.isTokenized = true
  }

  parseDiscussionRequest() {
    // The native request view reads content_raw. This HTML stays for search text, without the vote row.
    this.discussionRequest = this.contentRaw?.replace(
      /<tr\b[^>]*>\s*<td\b[^>]*>\s*akce\s*(?:<\/td>)?\s*<td\b[^>]*>[\s\S]*?<\/tr>/gi,
      '',
    )
    this.clearText = this.replaceHtmlEntitiesAndTags(this.discussionRequest)
    this.isParsed = true
    this.isTokenized = true
  }

  finalizeText() {
    this.clearText = ''
    this.clearTextWithUrls = ''
    this.contentParts.forEach((p, i) => {
      if (p?.length > 0 && !p.startsWith('###')) {
        p = this.replaceHtmlEntitiesAndTags(p)
        if (!p || (p && p.length === 0)) {
          this.contentParts.splice(i, 1)
        } else {
          this.contentParts[i] = p
          this.clearText += this.contentParts[i]
          this.clearTextWithUrls += this.contentParts[i]
        }
      } else if (p?.length > 3 && p.startsWith(TOKEN.REPLY)) {
        const link = this.replies.filter(l => l.id === p.replace(TOKEN.REPLY, ''))[0]
        this.clearText += `${link.text} `
        this.clearTextWithUrls += `[${link.text}]( ${link.url} )`
      } else if (p?.length > 3 && p.startsWith(TOKEN.LINK)) {
        const link = this.links.filter(l => l.id === p.replace(TOKEN.LINK, ''))[0]
        this.clearText += `${link.text} `
        this.clearTextWithUrls += `[${link.text}]( ${link.url} )`
      } else if (p?.length > 3 && p.startsWith(TOKEN.TEXT_BOLD)) {
        const text = this.textsBold.filter(l => l.id === p.replace(TOKEN.TEXT_BOLD, ''))[0]
        this.clearText += `${text.text} `
        this.clearTextWithUrls += `${text.text} `
      } else if (p?.length > 3 && p.startsWith(TOKEN.TEXT_ITALIC)) {
        const text = this.textsItalic.filter(l => l.id === p.replace(TOKEN.TEXT_ITALIC, ''))[0]
        this.clearText += `${text.text} `
        this.clearTextWithUrls += `${text.text} `
      } else if (p?.length > 3 && p.startsWith(TOKEN.IMG)) {
        const img = this.images.filter(l => l.id === p.replace(TOKEN.IMG, ''))[0]
        this.clearTextWithUrls += `${img.src}`
      } else if (p?.length > 3 && p.startsWith(TOKEN.YT)) {
        const vid = this.ytBlocks.filter(l => l.id === p.replace(TOKEN.YT, ''))[0]
        this.clearText += `[${vid.text}] `
        this.clearTextWithUrls += `[${vid.text}]`
      }
    })
  }

  replaceHtmlEntitiesAndTags(text) {
    text = he.decode(text)
    return text
      .trim()
      .split('<br>')
      .join('\n')
      .split('<br />')
      .join('\n')
      .replace(/(<([^>]+)>)/gi, '')
  }

  fixLink(url) {
    return url?.startsWith('/') ? `https://nyx.cz${url}` : url
  }
}

export const parsePostsContent = posts => {
  for (const post of posts || []) {
    try {
      if (post && !post.parsed) {
        const parser = new Parser(post.content, post.post_type || post.content_raw?.type, post.content_raw)
        post.parsed = parser.parse()
        attachPollMedia(post)
      }
    } catch (e: any) {
      Bugfender.error('ERROR_PARSER', e?.stack || String(e))
    }
  }
  return posts
}

export const parseNotificationsContent = notifications => {
  try {
    for (const notification of notifications) {
      notification.data = parsePostsContent([notification.data])[0]
      if (notification?.details?.replies?.length) {
        notification.details.replies = parsePostsContent(notification.details.replies)
      }
    }
  } catch (e) {
    Bugfender.error('ERROR_PARSER', e.stack)
  }
  return notifications
}

export const notificationPosts = (notifications: any[] = []) => {
  const posts: any[] = []
  for (const notification of notifications) {
    if (notification?.data) {
      posts.push(notification.data)
    }
    if (notification?.details?.replies?.length) {
      posts.push(...notification.details.replies)
    }
  }
  return posts
}

export const prepareNotifications = async (
  notifications: any[] = [],
  themeBaseFontSize?,
  imageDownloadMaxKb?: number | null,
  onProgress?: (event: FetchProgressEvent) => void,
  imageFileTimeoutMs?: number,
  imageSizeTimeoutMs?: number,
) => {
  const parsed = parseNotificationsContent(notifications)
  const posts = notificationPosts(parsed)
  if (posts.length) {
    await applyImageDownloadPolicy(posts, imageDownloadMaxKb, onProgress, imageFileTimeoutMs, imageSizeTimeoutMs)
    if (themeBaseFontSize) {
      await getBlockSizes(posts, themeBaseFontSize, undefined, onProgress)
    }
  }
  return parsed
}

export const recountDiscussionList = discussions => {
  try {
    return discussions.map(d => {
      const unreadPostCount = Math.max(
        d.new_posts_count || 0,
        d.new_replies_count || 0,
        d.new_images_count || 0,
        d.new_links_count || 0,
      ) // new_posts_count is weird sometimes
      return { ...d, unreadPostCount }
    })
  } catch (e) {
    Bugfender.error('ERROR_PARSER', e.stack)
  }
  return discussions
}

export const preparePosts = async (
  newPosts: any[],
  oldPosts: any[] = [],
  calculateSizes = false,
  themeBaseFontSize?,
  imageDownloadMaxKb?: number | null,
  onProgress?: (event: FetchProgressEvent) => void,
  cacheEntry?: { posts?: Record<string, any> } | null,
  imageFileTimeoutMs?: number,
  imageSizeTimeoutMs?: number,
  markdownEnabled = true,
) => {
  const distinctPosts = getDistinctPosts(newPosts, oldPosts)
  const parsedPosts = parsePostsContent(distinctPosts)
  if (cacheEntry) {
    applyCachedLayouts(parsedPosts, cacheEntry, imageDownloadMaxKb, markdownEnabled)
  }
  if (calculateSizes) {
    const pending = postsNeedingLayout(parsedPosts)
    if (pending.length) {
      await applyImageDownloadPolicy(pending, imageDownloadMaxKb, onProgress, imageFileTimeoutMs, imageSizeTimeoutMs)
      await getBlockSizes(pending, themeBaseFontSize, undefined, onProgress, markdownEnabled)
    }
    return assignPostOffsets(parsedPosts)
  }
  return parsedPosts
}
