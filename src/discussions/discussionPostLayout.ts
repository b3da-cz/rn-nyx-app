export const copyDiscussionPosts = (posts: any[]) =>
  posts.map(post => post?.parsed ? { ...post, parsed: { ...post.parsed } } : { ...post })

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
