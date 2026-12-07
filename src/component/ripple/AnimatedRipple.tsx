import React, { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Pressable, StyleSheet, View, type PressableProps } from 'react-native'

type Props = Omit<PressableProps, 'children' | 'android_ripple'> & {
  children: React.ReactNode
  color: string
  duration: number
}

export function AnimatedRipple({
  children, color, duration, style, onLayout, onPressIn, onPressOut, ...props
}: Props) {
  const bounds = useRef({ width: 0, height: 0 })
  const origin = useRef(new Animated.ValueXY()).current
  const scale = useRef(new Animated.Value(0)).current
  const opacity = useRef(new Animated.Value(0)).current
  const startedAt = useRef(0)
  const [size, setSize] = useState(0)

  useEffect(() => () => {
    scale.stopAnimation()
    opacity.stopAnimation()
  }, [opacity, scale])

  return (
    <Pressable
      {...props}
      style={style}
      onLayout={event => {
        const { width, height } = event.nativeEvent.layout
        bounds.current = { width, height }
        onLayout?.(event)
      }}
      onPressIn={event => {
        const { width, height } = bounds.current
        const { locationX, locationY } = event.nativeEvent
        const x = Number.isFinite(locationX) ? Math.min(width, Math.max(0, locationX)) : width / 2
        const y = Number.isFinite(locationY) ? Math.min(height, Math.max(0, locationY)) : height / 2
        const distance = Math.hypot(Math.max(x, width - x), Math.max(y, height - y))
        setSize(distance * 2)
        origin.setValue({ x: x - distance, y: y - distance })
        startedAt.current = Date.now()
        opacity.setValue(1)
        scale.setValue(0)
        Animated.timing(scale, {
          toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false,
        }).start()
        onPressIn?.(event)
      }}
      onPressOut={event => {
        Animated.timing(opacity, {
          toValue: 0,
          delay: Math.max(0, duration / 3 - (Date.now() - startedAt.current)),
          duration: Math.round(duration * 0.65),
          useNativeDriver: true,
          isInteraction: false,
        }).start()
        onPressOut?.(event)
      }}>
      {children}
      {size > 0 && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]}>
          <Animated.View
            style={[
              styles.ripple,
              {
                backgroundColor: color,
                width: size,
                height: size,
                borderRadius: size / 2,
                opacity,
                transform: [...origin.getTranslateTransform(), { scale }],
              },
            ]}
          />
        </View>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  ripple: { position: 'absolute', top: 0, left: 0 },
  clip: { overflow: 'hidden' },
})
