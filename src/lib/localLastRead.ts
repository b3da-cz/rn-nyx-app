export type LocalLastReadEntry = { postId: number; unreadCount: number }
export type LocalLastReadStore = Record<string, LocalLastReadEntry>

export function localLastReadKey(discussionId: string | number) {
  const id = Number(discussionId)
  return Number.isSafeInteger(id) && id > 0 ? String(id) : undefined
}

export function normalizeLocalLastReadEntry(raw: unknown): LocalLastReadEntry | undefined {
  const entry = raw && typeof raw === 'object' ? raw as Record<string, unknown> : undefined
  const postId = Math.trunc(typeof raw === 'number' ? raw : Number(entry?.postId))
  if (!Number.isSafeInteger(postId) || postId <= 0) return undefined
  const count = Number(entry?.unreadCount)
  return { postId, unreadCount: Number.isFinite(count) && count >= 0 ? Math.trunc(count) : 1 }
}

export function normalizeLocalLastRead(raw: unknown): LocalLastReadStore {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const result: LocalLastReadStore = {}
  for (const [id, value] of Object.entries(raw)) {
    const key = localLastReadKey(id)
    const entry = normalizeLocalLastReadEntry(value)
    if (key && entry) result[key] = entry
  }
  return result
}

export function isLocalLastReadEnabled(config?: { isLocalLastReadEnabled?: boolean } | null): boolean {
  return config?.isLocalLastReadEnabled !== false
}

export function serverLastSeenPostId(discussion: any) {
  return discussion && '_serverLastSeenPostId' in discussion
    ? discussion._serverLastSeenPostId
    : discussion?.last_seen_post_id
}

export function applyLocalLastReadToDiscussions(discussions: any[], entries: LocalLastReadStore, enabled: boolean): any[] {
  return discussions.map(discussion => {
    if (!discussion) return discussion
    const key = localLastReadKey(discussion.discussion_id ?? discussion.id)
    const entry = enabled && key ? entries[key] : undefined
    if (entry) return {
      ...discussion,
      _serverLastSeenPostId: serverLastSeenPostId(discussion),
      last_seen_post_id: entry.postId,
      localUnreadCount: entry.unreadCount,
    }
    if ('localUnreadCount' in discussion || '_serverLastSeenPostId' in discussion) {
      const restored = { ...discussion, last_seen_post_id: serverLastSeenPostId(discussion) }
      delete restored.localUnreadCount
      delete restored._serverLastSeenPostId
      return restored
    }
    return discussion
  })
}
