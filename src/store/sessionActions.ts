import { invalidateCustomReminderMemory } from '../lib/customReminders'
import { invalidateDiscussionCache, invalidateDiscussionListCache, invalidateFeedCache } from '../lib/discussionCacheIo'
import { Nyx } from '../lib/Nyx'
import { Storage } from '../lib/Storage'
import { hydrateLocalLastRead } from './localLastReadActions'
import { cancelDraftFlush } from './messageDraftActions'
import { clearAccountStorage } from '../settings/persistence'
import { persistAuth, requestAuth, restoreAuth, verifyAuth, type StoredAuth } from '../session/authentication'
import { subscribeAccountFcm } from './fcmSettings'
import { selectSessionPhase, sessionPhaseChanged, type SessionRuntime } from './session'
import { hydrateSettings } from './settingsActions'
import { bindCustomLists } from './customReminderBinding'
import { subscribeUnreadCounts } from './unreadCounts'
import type { AppDispatch, RootState } from './store'

function attachClient(runtime: SessionRuntime, dispatch: AppDispatch) {
  const client = new Nyx()
  runtime.client = client
  const observer = client.api.onLogout.subscribe().then(() => {
    if (runtime.client === client) void dispatch(endSession())
  })
  runtime.stopLogout = () => observer.unsubscribe()
  return client
}

function openSession(runtime: SessionRuntime, dispatch: AppDispatch, client: Nyx, forceFcm = false) {
  runtime.stopCustomLists = bindCustomLists(client, dispatch, runtime)
  runtime.stopUnreadCounts = subscribeUnreadCounts(client.api.onContextUpdate, dispatch)
  void dispatch(subscribeAccountFcm(client, forceFcm)).catch(() => console.warn('Failed to register notifications'))
  dispatch(sessionPhaseChanged('signedIn'))
}

export const bootstrapSession = () =>
  (dispatch: AppDispatch, _getState: () => RootState, runtime: SessionRuntime) => {
    if (runtime.bootstrap) return runtime.bootstrap
    runtime.bootstrap = Promise.resolve().then(async () => {
      let client: Nyx | undefined
      try {
        client = runtime.client ?? attachClient(runtime, dispatch)
        await dispatch(hydrateLocalLastRead())
        await dispatch(hydrateSettings())
        if (runtime.client !== client) return
        const auth: StoredAuth | null = await Storage.getAuth(true).catch(error => {
          runtime.authReadFailed = true
          throw error
        })
        if (runtime.client !== client) return
        runtime.authReadFailed = false
        const phase = auth ? restoreAuth(client, auth) : 'signedOut'
        if (phase === 'signedOut') {
          await dispatch(endSession())
        } else if (phase === 'signedIn') {
          openSession(runtime, dispatch, client)
        } else {
          dispatch(sessionPhaseChanged(phase))
        }
      } catch {
        if (runtime.client === client) dispatch(sessionPhaseChanged('signedOut'))
      }
    })
    return runtime.bootstrap
  }

export const requestLogin = (input: string, testToken?: string) =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    const username = input.trim()
    if (!username || selectSessionPhase(getState()) !== 'signedOut') return
    if (runtime.authReadFailed) {
      runtime.bootstrap = undefined
      dispatch(sessionPhaseChanged('requesting'))
      await dispatch(bootstrapSession())
      if (runtime.authReadFailed || selectSessionPhase(getState()) !== 'signedOut') return
    }
    const client = runtime.client ?? attachClient(runtime, dispatch)
    const isCurrent = () => runtime.client === client
    dispatch(sessionPhaseChanged('requesting'))
    try {
      const auth = await requestAuth(client, username, testToken)
      if (!isCurrent()) return
      if (auth && await persistAuth(client, auth, isCurrent)) {
        if (!isCurrent()) return
        if (auth.isConfirmed) openSession(runtime, dispatch, client, true)
        else dispatch(sessionPhaseChanged('confirmation'))
        return
      }
    } catch {
      // The SDK reports service errors through its own notification observer.
    }
    if (isCurrent()) dispatch(sessionPhaseChanged('signedOut'))
  }

export const confirmSession = () =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    const client = runtime.client
    if (!client || selectSessionPhase(getState()) !== 'confirmation') return
    const isCurrent = () => runtime.client === client
    dispatch(sessionPhaseChanged('confirming'))
    try {
      const valid = await verifyAuth(client)
      if (!isCurrent()) return
      if (valid && await persistAuth(client, { ...client.api.getAuth(), isConfirmed: true }, isCurrent)) {
        if (isCurrent()) openSession(runtime, dispatch, client, true)
        return
      }
    } catch {
      // Return to the pairing screen so the user can retry.
    }
    if (isCurrent()) dispatch(sessionPhaseChanged('confirmation'))
  }

const endSession = () =>
  async (dispatch: AppDispatch, _getState: () => RootState, runtime: SessionRuntime) => {
    const client = runtime.client
    if (!client) return
    runtime.client = undefined
    runtime.eventAttendance = undefined
    runtime.stopLogout?.()
    runtime.stopLogout = undefined
    client.dispose()
    const clearing = clearAccountStorage()
    dispatch(sessionPhaseChanged('signingOut'))
    runtime.stopLlm?.()
    runtime.stopLlm = undefined
    runtime.stopCustomLists?.()
    runtime.stopCustomLists = undefined
    runtime.stopUnreadCounts?.()
    runtime.stopUnreadCounts = undefined
    cancelDraftFlush(runtime)
    try {
      await clearing
    } catch {
      console.warn('Failed to clear account storage')
    }
    await Promise.all([
      invalidateDiscussionCache(), invalidateDiscussionListCache(), invalidateFeedCache(), invalidateCustomReminderMemory(),
    ])
    await dispatch(hydrateSettings())
    dispatch(sessionPhaseChanged('signedOut'))
  }
