import { mailDraftKey, normalizeMessageDrafts, type DraftBucket } from '../lib/messageDrafts'
import { Storage } from '../lib/Storage'
import { runSettingsOperation, settingsGeneration } from '../settings/persistence'
import { messageDraftChanged, messageDraftsLoaded, messageDraftsSaved, selectMessageDraft } from './messageDrafts'
import { selectSessionPhase, type SessionRuntime } from './session'
import type { AppDispatch, RootState } from './store'

const canAccessDrafts = (state: RootState, generation: number) =>
  generation === settingsGeneration() && selectSessionPhase(state) !== 'signingOut'

export function cancelDraftFlush(runtime: SessionRuntime) {
  if (runtime.draftFlushTimer) clearTimeout(runtime.draftFlushTimer)
  runtime.draftFlushTimer = undefined
}

export const hydrateMessageDrafts = (generation: number) =>
  (dispatch: AppDispatch, getState: () => RootState) => {
    if (!canAccessDrafts(getState(), generation)) return Promise.resolve(false)
    if (getState().messageDrafts.hydrated) return Promise.resolve(true)
    return runSettingsOperation(async () => {
      if (!canAccessDrafts(getState(), generation)) return false
      if (getState().messageDrafts.hydrated) return true
      const stored = await Storage.getMessageDrafts()
      if (!canAccessDrafts(getState(), generation)) return false
      dispatch(messageDraftsLoaded(normalizeMessageDrafts(stored)))
      return true
    }).catch(error => {
      console.warn('Failed to load message drafts', error)
      return false
    })
  }

export const flushMessageDrafts = (generation: number) =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    if (!canAccessDrafts(getState(), generation)) return
    cancelDraftFlush(runtime)
    if (getState().messageDrafts.revision === getState().messageDrafts.savedRevision) return
    if (!(await dispatch(hydrateMessageDrafts(generation)))) return
    await runSettingsOperation(async () => {
      if (!canAccessDrafts(getState(), generation)) return
      const { drafts, revision, savedRevision } = getState().messageDrafts
      if (revision === savedRevision) return
      await Storage.setMessageDrafts(drafts)
      if (canAccessDrafts(getState(), generation)) dispatch(messageDraftsSaved(revision))
    }).catch(error => console.warn('Failed to save message drafts', error))
  }

export const rememberDraft = (generation: number, bucket: DraftBucket, key: string, text: string) =>
  (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    if (!canAccessDrafts(getState(), generation) || !key) return
    dispatch(messageDraftChanged({ bucket, key, text }))
    cancelDraftFlush(runtime)
    runtime.draftFlushTimer = setTimeout(() => {
      runtime.draftFlushTimer = undefined
      void dispatch(flushMessageDrafts(generation))
    }, 300)
  }

export const readMessageDraft = (generation: number, bucket: DraftBucket, key: string) =>
  (_dispatch: AppDispatch, getState: () => RootState) =>
    canAccessDrafts(getState(), generation) ? selectMessageDraft(getState(), bucket, key) : ''

export const clearSentDraft = (generation: number, bucket: DraftBucket, key: string, sentText: string) =>
  (dispatch: AppDispatch, getState: () => RootState) => {
    if (!canAccessDrafts(getState(), generation) || selectMessageDraft(getState(), bucket, key) !== sentText) return
    dispatch(rememberDraft(generation, bucket, key, ''))
  }

export const openMailDraft = (generation: number, previousKey: string, recipient: string, text: string) =>
  (dispatch: AppDispatch) => {
    const key = mailDraftKey(recipient)
    if (!previousKey && text.trim()) dispatch(rememberDraft(generation, 'mail', key, text))
    return dispatch(readMessageDraft(generation, 'mail', key))
  }
