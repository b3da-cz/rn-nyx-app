import { runSettingsOperation, settingsGeneration } from '../settings/persistence'
import {
  cachedPageResponse, discussionQueryParts, findCachedDiscussion, normalizeDiscussionCacheLimit,
  putCachedDiscussion, syncCachedPage, touchCachedDiscussion,
} from '../lib/discussionCache'
import { readCachedDiscussion, updateDiscussionCache } from '../lib/discussionCacheIo'

export const readDiscussionPageCache = (id: string | number, enabled: boolean) =>
  enabled ? readCachedDiscussion(id).catch(() => null) : Promise.resolve(null)

export async function loadDiscussionPage(
  query: string | number,
  fetchPage: () => Promise<any> | undefined,
  cacheEnabled: boolean,
) {
  const { discussionId, pageKey } = discussionQueryParts(String(query))
  const cache = readDiscussionPageCache(discussionId, cacheEnabled)
  let response
  let failure: { error: unknown } | undefined
  try {
    response = await fetchPage()
  } catch (error) {
    failure = { error }
  }
  const cacheEntry = await cache
  const cached = !response || response.error ? cachedPageResponse(cacheEntry, pageKey) : null
  if (failure && !cached) throw failure.error
  return { discussionId, pageKey, cacheEntry, response: cached || response, fromCache: !!cached }
}

export function writeDiscussionPage(
  generation: number, discussionId: string | number, pageKey: string, response: any,
  posts: any[], header: any[] | undefined, cacheLimit: unknown,
) {
  if (!discussionId) return Promise.resolve()
  const limit = normalizeDiscussionCacheLimit(cacheLimit)
  return runSettingsOperation(async () => {
    if (generation !== settingsGeneration()) return
    await updateDiscussionCache(current => {
      const touched = touchCachedDiscussion(current, discussionId, limit)
      let entry = findCachedDiscussion(touched, discussionId)
      if (!entry) return current
      entry = syncCachedPage(entry, pageKey, posts)
      if (header?.length) entry = syncCachedPage(entry, 'header', header)
      const common = response?.discussion_common
      if (common) {
        const rawHeader = common.discussion_specific_data?.header
        entry = {
          ...entry,
          common: Array.isArray(rawHeader) ? {
            ...common,
            discussion_specific_data: {
              ...common.discussion_specific_data,
              header: rawHeader.map(item => {
                if (!item || typeof item !== 'object' || !('parsed' in item)) return item
                const raw = { ...item }
                delete raw.parsed
                return raw
              }),
            },
          } : common,
        }
      }
      const next = putCachedDiscussion(touched, entry)
      return { ...next, discussions: next.discussions.slice(0, limit) }
    })
  })
}
