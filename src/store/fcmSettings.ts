import { requestFcmRegistration, requestFcmRemoval } from '../lib/FCM'
import type { Nyx } from '../lib/Nyx'
import { settingsGeneration } from '../settings/persistence'
import { selectSettings } from './settings'
import { saveSettings } from './settingsActions'
import type { AppDispatch, RootState } from './store'

let pending: Promise<unknown> = Promise.resolve()

function runFcmOperation(operation: (generation: number) => Promise<unknown>) {
  const generation = settingsGeneration()
  const result = pending.then(async () => {
    if (generation === settingsGeneration()) await operation(generation)
  })
  pending = result.catch(() => undefined)
  return result
}

export const subscribeAccountFcm = (nyx: Nyx, force = false) =>
  (dispatch: AppDispatch, getState: () => RootState) => runFcmOperation(async generation => {
    if (!force && selectSettings(getState()).isFCMSubscribed) return
    const patch = await requestFcmRegistration(nyx, () => generation === settingsGeneration())
    if (patch) await dispatch(saveSettings(patch, generation))
  })

export const unsubscribeAccountFcm = (nyx: Nyx) =>
  (dispatch: AppDispatch) => runFcmOperation(async generation => {
    const patch = await requestFcmRemoval(nyx)
    if (patch) await dispatch(saveSettings(patch, generation))
  })
