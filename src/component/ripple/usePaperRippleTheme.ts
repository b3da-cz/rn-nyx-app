import { useEffect, useMemo, useState } from 'react'
import { AccessibilityInfo } from 'react-native'
import { useTheme as usePaperTheme } from 'react-native-paper'
import type { Theme } from '../../lib/Theme'
import { rippleDurations, type RippleOpacity, type RippleSpeed } from '../../settings/rippleSettings'
import { AnimatedRipple } from './AnimatedRipple'

export function usePaperRippleTheme(theme: Theme, speed: RippleSpeed, opacity: RippleOpacity | null) {
  const [reduceMotion, setReduceMotion] = useState(false)
  const wantsAnimation = speed !== 'default'

  useEffect(() => {
    if (!wantsAnimation) return
    let active = true
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion)
    AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (active) setReduceMotion(enabled)
    }).catch(() => undefined)
    return () => {
      active = false
      subscription.remove()
    }
  }, [wantsAnimation])

  return useMemo(() => ({
    ...theme,
    appRipple: {
      opacity: opacity == null ? undefined : opacity / 100,
      animation: speed !== 'default' && !reduceMotion && theme.animation.scale > 0
        ? { component: AnimatedRipple, duration: rippleDurations[speed] }
        : undefined,
    },
  }), [theme, speed, opacity, reduceMotion])
}

export function usePaperRipple() {
  const { appRipple } = usePaperTheme() as ReturnType<typeof usePaperRippleTheme>
  return appRipple
}
