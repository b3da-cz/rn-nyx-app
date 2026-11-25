import { isLlmResultExpired } from './llmAgents'
import { Storage } from './Storage'
import { runSettingsOperation, settingsGeneration } from '../settings/persistence'

export type LlmHistoryItem = {
  id: string
  createdAt: string
  discussionId: number | string
  discussionTitle: string
  modelId: string
  modelName?: string
  dateFrom?: string
  dateTo?: string
  postCount: number
  prompt: string
  response: string
  reasoning?: string
  durationMs?: number
  usage?: {
    prompt_tokens?: number
    completion_tokens?: number
    total_tokens?: number
  }
  expiresAt?: string | null
}

export function formatDuration(durationMs?: number): string {
  if (durationMs == null || isNaN(durationMs)) {
    return ''
  }
  if (durationMs < 1000) {
    return `${durationMs} ms`
  }
  return `${(durationMs / 1000).toFixed(1)} s`
}

function formatCurrentDateTime(d = new Date()): string {
  const pad = (n: number) => `${n}`.padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function generateUuidV4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

async function readLlmHistory(): Promise<LlmHistoryItem[]> {
  const list = await Storage.getLlmHistory()
  return Array.isArray(list) ? list : []
}

const historyListeners = new Set<(history: LlmHistoryItem[]) => void>()

export function subscribeLlmHistory(listener: (history: LlmHistoryItem[]) => void) {
  historyListeners.add(listener)
  return () => { historyListeners.delete(listener) }
}

function publishHistory(history: LlmHistoryItem[]) {
  historyListeners.forEach(listener => listener(history))
}

export function purgeExpiredLlmHistory(now = Date.now()): Promise<LlmHistoryItem[]> {
  const generation = settingsGeneration()
  return runSettingsOperation(async () => {
    if (generation !== settingsGeneration()) return []
    const list = await readLlmHistory()
    if (generation !== settingsGeneration()) return []
    const kept = list.filter(item => !isLlmResultExpired(item, now))
    if (kept.length !== list.length) await Storage.setLlmHistory(kept)
    if (generation === settingsGeneration()) publishHistory(kept)
    return kept
  })
}

export async function getLlmHistory(): Promise<LlmHistoryItem[]> {
  try {
    return await purgeExpiredLlmHistory()
  } catch (e) {
    console.warn('Failed to load LLM history', e)
    return []
  }
}

type NewHistoryItem = Omit<LlmHistoryItem, 'id' | 'createdAt'>

export function addLlmHistoryEntry(item: NewHistoryItem): Promise<LlmHistoryItem>
export function addLlmHistoryEntry(
  item: NewHistoryItem,
  current: () => boolean,
  onSaved: (item: LlmHistoryItem, history: LlmHistoryItem[]) => void,
): Promise<LlmHistoryItem | undefined>
export function addLlmHistoryEntry(
  item: NewHistoryItem,
  current = () => true,
  onSaved?: (item: LlmHistoryItem, history: LlmHistoryItem[]) => void,
) {
  const generation = settingsGeneration()
  const valid = () => generation === settingsGeneration() && current()
  return runSettingsOperation(async () => {
    if (!valid()) return
    const existing = await readLlmHistory()
    if (!valid()) return
    const fullItem = { id: generateUuidV4(), createdAt: formatCurrentDateTime(), ...item }
    const updated = [fullItem, ...existing.filter(entry => !isLlmResultExpired(entry))].slice(0, 500)
    await Storage.setLlmHistory(updated)
    if (!valid()) {
      // Logout clears storage itself. A cancellation during the write only rolls back this addition.
      if (generation === settingsGeneration()) await Storage.setLlmHistory(existing)
      return
    }
    if (onSaved) onSaved(fullItem, updated)
    else publishHistory(updated)
    return fullItem
  })
}

export function deleteLlmHistoryEntry(id: string): Promise<LlmHistoryItem[]> {
  const generation = settingsGeneration()
  return runSettingsOperation(async () => {
    if (generation !== settingsGeneration()) return []
    const existing = await readLlmHistory()
    if (generation !== settingsGeneration()) return []
    const updated = existing.filter(item => item.id !== id && !isLlmResultExpired(item))
    await Storage.setLlmHistory(updated)
    if (generation === settingsGeneration()) publishHistory(updated)
    return updated
  })
}

export function clearLlmHistory(): Promise<void> {
  const generation = settingsGeneration()
  return runSettingsOperation(async () => {
    if (generation !== settingsGeneration()) return
    await Storage.setLlmHistory([])
    if (generation === settingsGeneration()) publishHistory([])
  })
}
