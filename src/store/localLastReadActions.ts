import { localLastReadKey, normalizeLocalLastRead, normalizeLocalLastReadEntry } from '../lib/localLastRead'
import { Storage } from '../lib/Storage'
import { runSettingsOperation, settingsGeneration } from '../settings/persistence'
import {
  localLastReadChanged, localLastReadLoaded, selectLocalLastRead, selectLocalLastReadEnabled, selectLocalLastReadEntries,
} from './localLastRead'
import { selectSessionPhase } from './session'
import type { AppDispatch, RootState } from './store'

const canUseLocalLastRead = (state: RootState, generation: number) =>
  generation === settingsGeneration() && selectSessionPhase(state) !== 'signingOut'

export const hydrateLocalLastRead = () => (dispatch: AppDispatch, getState: () => RootState) => {
  const generation = settingsGeneration()
  if (!canUseLocalLastRead(getState(), generation)) return Promise.resolve(false)
  if (selectLocalLastRead(getState()).hydrated) return Promise.resolve(true)
  return runSettingsOperation(async () => {
    if (!canUseLocalLastRead(getState(), generation)) return false
    if (selectLocalLastRead(getState()).hydrated) return true
    const raw = await Storage.getLocalLastReadStore()
    if (!canUseLocalLastRead(getState(), generation)) return false
    dispatch(localLastReadLoaded(normalizeLocalLastRead(raw)))
    return true
  }).catch(error => {
    console.warn('Failed to load local last read', error)
    return false
  })
}

function persistLocalLastRead(getState: () => RootState) {
  const generation = settingsGeneration()
  runSettingsOperation(async () => {
    const state = getState()
    if (canUseLocalLastRead(state, generation) && selectLocalLastRead(state).hydrated) {
      await Storage.setLocalLastReadStore(selectLocalLastReadEntries(state))
    }
  }).catch(error => console.warn('Failed to save local last read', error))
}

export const toggleLocalLastRead = (discussionId: string | number, postId: string | number, unreadCount: number) =>
  (dispatch: AppDispatch, getState: () => RootState) => {
    const state = getState()
    if (!selectLocalLastRead(state).hydrated || !selectLocalLastReadEnabled(state)) return undefined
    const key = localLastReadKey(discussionId)
    const candidate = normalizeLocalLastReadEntry({ postId, unreadCount })
    if (!key || !candidate) return undefined
    const current = selectLocalLastReadEntries(state)[key]
    const entry = current?.postId === candidate.postId ? null : candidate
    dispatch(localLastReadChanged({ discussionId: key, entry }))
    persistLocalLastRead(getState)
    return entry
  }

export const consumeLocalLastRead = (discussionId: string | number) =>
  (dispatch: AppDispatch, getState: () => RootState) => {
    const state = getState()
    if (!selectLocalLastReadEnabled(state)) return null
    const key = localLastReadKey(discussionId)
    if (!key) return null
    const entry = selectLocalLastReadEntries(state)[key]
    if (!entry) return null
    dispatch(localLastReadChanged({ discussionId: key, entry: null }))
    persistLocalLastRead(getState)
    return entry.postId
  }
