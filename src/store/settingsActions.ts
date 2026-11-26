import { Storage } from '../lib/Storage'
import { setAppLanguage } from '../lib/Strings'
import { setConfiguredImageTimeouts } from '../lib/imageDownload'
import type { AppSettings } from '../settings/config'
import { migrateStoredSettings, normalizeSettings, type StoredSettings } from '../settings/normalizeSettings'
import { loadLlmCredentials, runSettingsOperation, settingsGeneration } from '../settings/persistence'
import { configLoaded, filtersLoaded, selectSettings } from './settings'
import type { AppDispatch, RootState } from './store'

export type SettingsUpdate = Partial<StoredSettings> | ((current: AppSettings) => Partial<StoredSettings>)

function publishSettings(dispatch: AppDispatch, stored?: StoredSettings) {
  const config = normalizeSettings(stored)
  loadLlmCredentials(stored || {})
  setAppLanguage(config.language || 'auto')
  setConfiguredImageTimeouts(config.imageFileTimeoutMs, config.imageSizeTimeoutMs)
  dispatch(configLoaded(config))
  return config
}

async function readFilters() {
  const [filters, blockedUsers] = await Promise.all([Storage.getFilters(), Storage.getBlockedUsers()])
  return {
    filters: Array.isArray(filters) ? filters : [],
    blockedUsers: Array.isArray(blockedUsers) ? blockedUsers : [],
  }
}

export const hydrateSettings = () => (dispatch: AppDispatch, getState: () => RootState) => runSettingsOperation(async () => {
  const generation = settingsGeneration()
  const [config, filters, blockedUsers] = await Promise.allSettled([
    Storage.getConfig(), Storage.getFilters(), Storage.getBlockedUsers(),
  ])
  if (generation !== settingsGeneration()) return selectSettings(getState())
  if (filters.status === 'rejected' || blockedUsers.status === 'rejected') {
    console.warn('Failed to load content filters')
  }
  dispatch(filtersLoaded({
    filters: filters.status === 'fulfilled' && Array.isArray(filters.value) ? filters.value : [],
    blockedUsers: blockedUsers.status === 'fulfilled' && Array.isArray(blockedUsers.value) ? blockedUsers.value : [],
  }))
  try {
    if (config.status === 'rejected') throw config.reason
    const stored = config.value
    const migrated = stored ? migrateStoredSettings(stored) : undefined
    if (stored && migrated !== stored) {
      await Storage.setConfig(migrated).catch(() => console.warn('Failed to migrate settings'))
    }
    if (generation !== settingsGeneration()) return selectSettings(getState())
    return publishSettings(dispatch, migrated)
  } catch {
    console.warn('Failed to load settings')
    const current = selectSettings(getState())
    return current.isLoaded || generation !== settingsGeneration() ? current : publishSettings(dispatch)
  }
})

export const saveSettings = (update: SettingsUpdate, generation = settingsGeneration()) =>
  (dispatch: AppDispatch, getState: () => RootState) => runSettingsOperation(async () => {
    if (generation !== settingsGeneration()) return false
    try {
      const stored: StoredSettings | null = await Storage.getConfig()
      const current = stored ? normalizeSettings(stored) : selectSettings(getState())
      const patch = typeof update === 'function' ? update(current) : update
      if (generation !== settingsGeneration()) return false
      const next = migrateStoredSettings({ ...(stored || current), ...patch })
      await Storage.setConfig(next)
      if (generation !== settingsGeneration()) return false
      publishSettings(dispatch, next)
      return true
    } catch {
      console.warn('Failed to save settings')
      return false
    }
  })

export const saveFilters = (filters: string[], blockedUsers: string[]) => (dispatch: AppDispatch) => {
  const generation = settingsGeneration()
  return runSettingsOperation(async () => {
    if (generation !== settingsGeneration()) return false
    try {
      const previous = await readFilters()
      if (generation !== settingsGeneration()) return false
      await Storage.setFilters(filters)
      try {
        await Storage.setBlockedUsers(blockedUsers)
      } catch (error) {
        await Storage.setFilters(previous.filters).catch(() => undefined)
        throw error
      }
      if (generation !== settingsGeneration()) return false
      dispatch(filtersLoaded({ filters, blockedUsers }))
      return true
    } catch {
      const persisted = await readFilters().catch(() => undefined)
      if (persisted && generation === settingsGeneration()) dispatch(filtersLoaded(persisted))
      console.warn('Failed to save filters')
      return false
    }
  })
}
