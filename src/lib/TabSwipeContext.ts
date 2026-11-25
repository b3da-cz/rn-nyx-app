import { createContext, useCallback, useContext, useEffect, useRef } from 'react'

export const TabSwipeContext = createContext<(key: symbol, blocked: boolean) => void>(() => {})

export function useTabSwipeBlocker() {
  const setBlocked = useContext(TabSwipeContext)
  const key = useRef(Symbol('horizontal gesture'))
  const block = useCallback(() => setBlocked(key.current, true), [setBlocked])
  const release = useCallback(() => setBlocked(key.current, false), [setBlocked])
  useEffect(() => release, [release])
  return { block, release }
}
