import { Storage } from '../lib/Storage'
import type { LlmCredentials, StoredSettings } from './normalizeSettings'

let pending: Promise<unknown> = Promise.resolve()
let generation = 0
let credentials: LlmCredentials = {}

export const settingsGeneration = () => generation
export const getLlmCredentials = () => credentials

export function loadLlmCredentials({ openRouterApiKey, openaiApiKey }: StoredSettings) {
  credentials = { openRouterApiKey, openaiApiKey }
}

export function runSettingsOperation<T>(operation: () => Promise<T>): Promise<T> {
  const result = pending.then(operation)
  pending = result.catch(() => undefined)
  return result
}

export function clearAccountStorage() {
  generation += 1
  credentials = {}
  return runSettingsOperation(() => Storage.removeAll({ preserveRatingPrompt: true }))
}
