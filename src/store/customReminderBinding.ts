import { getCustomReminderLists, subscribeCustomReminders } from '../lib/customReminders'
import type { Nyx } from '../lib/Nyx'
import { customListsLoaded } from './feeds'
import type { SessionRuntime } from './session'
import type { AppDispatch } from './store'

export function bindCustomLists(nyx: Nyx, dispatch: AppDispatch, runtime: SessionRuntime) {
  let active = true
  const publish = async () => {
    const lists = await getCustomReminderLists()
    if (active && runtime.client === nyx) dispatch(customListsLoaded(lists))
  }
  const refresh = () => { void publish().catch(error => console.warn(error)) }
  const stop = subscribeCustomReminders(refresh)
  refresh()
  return () => {
    active = false
    stop()
  }
}
