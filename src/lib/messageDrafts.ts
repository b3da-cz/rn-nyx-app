// Textarea drafts. Clubs are keyed by discussion id, mail by username.
// Attachments stay on the Nyx server and are not stored here.

export type DraftBucket = 'club' | 'mail'

export type MessageDraftStore = {
  club: Record<string, string>
  mail: Record<string, string>
}

export function emptyMessageDrafts(): MessageDraftStore {
  return { club: {}, mail: {} }
}

export function clubDraftKey(id?: number | string | null): string {
  const numeric = Number(id)
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return ''
  }
  return String(Math.trunc(numeric))
}

export function mailDraftKey(username?: string | null): string {
  return (username || '').trim().toUpperCase()
}

function stringMap(value: any): Record<string, string> {
  if (!value || typeof value !== 'object') {
    return {}
  }
  const out: Record<string, string> = {}
  for (const [key, text] of Object.entries(value)) {
    if (key && typeof text === 'string' && text.trim()) {
      out[key] = text
    }
  }
  return out
}

export function normalizeMessageDrafts(value: any): MessageDraftStore {
  return {
    club: stringMap(value?.club),
    mail: stringMap(value?.mail),
  }
}

export function readDraft(map: Record<string, string> | null | undefined, key: string): string {
  if (!key || !map) {
    return ''
  }
  const text = map[key]
  return typeof text === 'string' ? text : ''
}
