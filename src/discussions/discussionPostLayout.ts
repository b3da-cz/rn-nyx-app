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
