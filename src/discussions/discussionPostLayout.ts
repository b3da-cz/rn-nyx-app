import { recountPostOffsets } from '../lib/imageDownload'

export const copyDiscussionPosts = (posts: any[]) =>
  posts.map(post => post?.parsed ? { ...post, parsed: { ...post.parsed } } : { ...post })

export function applyMeasuredPostHeight(posts: any[], postId: number | string, height: number) {
  if (!Number.isFinite(height) || height <= 0) return posts
  const index = posts.findIndex(post => String(post?.id) === String(postId))
  const parsed = posts[index]?.parsed
  if (!parsed) return posts
  const change = height - (parsed.height || 0)
  if (Math.abs(change) <= 2 || (change < 0 && !parsed.images?.length)) return posts
  const resized = copyDiscussionPosts(posts)
  resized[index].parsed.height = height
  return recountPostOffsets(resized)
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
