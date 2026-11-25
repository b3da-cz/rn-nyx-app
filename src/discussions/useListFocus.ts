import { useEffect, useRef } from 'react'
import { InteractionManager } from 'react-native'

export function useListFocus(navigation: any, refresh: (force: boolean) => void, query?: unknown) {
  const latest = useRef(refresh)
  latest.current = refresh
  useEffect(() => {
    let scheduled: ReturnType<typeof InteractionManager.runAfterInteractions> | undefined
    const schedule = () => {
      scheduled?.cancel()
      scheduled = InteractionManager.runAfterInteractions(() => {
        if (navigation.isFocused()) latest.current(false)
      })
    }
    const stopFocus = navigation.addListener('focus', schedule)
    const stopTab = navigation.getParent()?.addListener('tabPress', () => {
      if (navigation.isFocused()) latest.current(true)
    })
    schedule()
    return () => {
      scheduled?.cancel()
      stopFocus()
      stopTab?.()
    }
  }, [navigation, query])
}
