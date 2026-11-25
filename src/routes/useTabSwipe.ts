import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { InteractionManager } from 'react-native'

export function useTabSwipe() {
  const swipeBlockers = useRef(new Set<symbol>())
  const [swipeBlocked, setSwipeBlocked] = useState(false)

  const setBlocked = useCallback((key: symbol, blocked: boolean) => {
    const blockers = swipeBlockers.current
    const wasBlocked = blockers.size > 0
    if (blocked) blockers.add(key)
    else blockers.delete(key)
    const isBlocked = blockers.size > 0
    if (wasBlocked !== isBlocked) setSwipeBlocked(isBlocked)
  }, [])

  const swipeInteractionRef = useRef<number | null>(null)
  const swipeSafetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearSwipeInteraction = useCallback(() => {
    if (swipeSafetyTimerRef.current) {
      clearTimeout(swipeSafetyTimerRef.current)
      swipeSafetyTimerRef.current = null
    }
    if (swipeInteractionRef.current != null) {
      InteractionManager.clearInteractionHandle(swipeInteractionRef.current)
      swipeInteractionRef.current = null
    }
  }, [])

  const tabScreenListeners = useMemo(
    () => ({
      swipeStart: () => {
        if (swipeSafetyTimerRef.current) {
          clearTimeout(swipeSafetyTimerRef.current)
        }
        if (swipeInteractionRef.current == null) {
          swipeInteractionRef.current = InteractionManager.createInteractionHandle()
        }
        swipeSafetyTimerRef.current = setTimeout(clearSwipeInteraction, 1500)
      },
      swipeEnd: () => {
        clearSwipeInteraction()
      },
      blur: () => {
        clearSwipeInteraction()
        swipeBlockers.current.clear()
        setSwipeBlocked(false)
      },
    }),
    [clearSwipeInteraction],
  )

  useEffect(() => {
    return () => {
      clearSwipeInteraction()
    }
  }, [clearSwipeInteraction])

  return { setBlocked, swipeBlocked, tabScreenListeners }
}
