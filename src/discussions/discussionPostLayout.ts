import { recountPostOffsets } from '../lib/imageDownload'
import { postCanFormatMarkdown } from '../lib/postMarkdown'

export const copyDiscussionPosts = (posts: any[]) =>
  posts.map(post => post?.parsed ? { ...post, parsed: { ...post.parsed } } : { ...post })

export const canPostShrinkHeight = (post: any) =>
  Boolean(post?.parsed?.images?.length || postCanFormatMarkdown(post) || post?.content_raw?.type === 'event')

export function applyMeasuredPostHeights(posts: any[], measurements: ReadonlyMap<string, number>) {
  if (!measurements.size || !posts.length) return posts
  let resized: any[] | null = null
  for (const [postId, height] of measurements) {
    if (!Number.isFinite(height) || height <= 0) continue
    const index = posts.findIndex(post => String(post?.id) === postId)
    if (index < 0) continue
    const target = resized ? resized[index] : posts[index]
    const parsed = target?.parsed
    if (!parsed) continue
    const change = height - (parsed.height || 0)
    if (Math.abs(change) <= 2 || (change < 0 && !canPostShrinkHeight(target))) continue
    if (!resized) resized = copyDiscussionPosts(posts)
    resized[index].parsed.height = height
  }
  return resized ? recountPostOffsets(resized) : posts
}

export function applyMeasuredPostHeight(posts: any[], postId: number | string, height: number) {
  if (!Number.isFinite(height) || height <= 0) return posts
  return applyMeasuredPostHeights(posts, new Map([[String(postId), height]]))
}

const positiveHeader = (headerHeight = 0) =>
  Number.isFinite(headerHeight) && headerHeight > 0 ? headerHeight : 0

export function discussionItemLayout(data: ArrayLike<any> | null | undefined, index: number, headerHeight = 0) {
  const length = (data && data[index]?.parsed?.height) || 300
  const itemOffset = Math.max(0, ((data && data[index]?.parsed?.offset) || index * 300) - length)
  return {
    length,
    offset: positiveHeader(headerHeight) + itemOffset,
    index,
  }
}

export function discussionPostOffset(posts: any[] | null | undefined, postId: number | string, headerHeight = 0) {
  const post = posts?.find(item => String(item?.id) === String(postId))
  if (post?.parsed?.offset == null || post?.parsed?.height == null) return null
  return positiveHeader(headerHeight) + Math.max(0, post.parsed.offset - post.parsed.height)
}

export function withDiscussionUnreadFlags(posts: any[], postId: number | string, strict = false) {
  const id = Number(postId)
  if (!Number.isFinite(id) || id <= 0) return posts
  return posts.map(post => {
    const unread = Number(post.id) > id ? true : strict ? false : post.new
    return unread === post.new ? post : { ...post, new: unread }
  })
}

export type DiscussionPostChange = {
  postId: string | number
  patch: Record<string, unknown> | null
}

export function applyDiscussionPostChanges(posts: any[], changes: DiscussionPostChange[]) {
  if (!changes.length) return posts
  let next = posts
  for (const { postId, patch } of changes) {
    const index = next.findIndex(post => String(post.id) === String(postId))
    if (index < 0) continue
    if (patch) {
      const updated = { ...next[index], ...patch }
      next = next.map((post, position) => position === index ? updated : post)
    } else {
      let offset = 0
      next = next.filter((_post, position) => position !== index).map(post => {
        if (!post.parsed) return post
        offset += post.parsed.height > 0 ? post.parsed.height : 0
        return { ...post, parsed: { ...post.parsed, offset } }
      })
    }
  }
  return next
}
