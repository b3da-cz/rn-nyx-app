import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  PixelRatio,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native'
import { overlay, Portal, Text, TouchableRipple } from 'react-native-paper'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { MaterialTopTabBar } from '@react-navigation/material-top-tabs'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Theme } from '../lib'
import {
  ANDROID_NAV_BAR_FALLBACK,
  navSheetRowMetrics,
  navSheetScrollMax,
  sheetBottomCover,
} from '../lib/navSheet'
import { tabBarStyles } from './tabBarStyles'

const ANIM_DURATION = 220
const OPEN_VELOCITY = 650
const OPEN_RATIO = 0.5

type Props = {
  config: any
  theme: Theme
  // Remaining props (state, navigation, descriptors, position, jumpTo, layout, ..)
  // are forwarded to the stock MaterialTopTabBar.
  [key: string]: any
}

/**
 * Only rendered when the "expandable navigation bar" option is enabled.
 *
 * The stock tab bar is drawn as a passive indicator (its own touches are
 * disabled), so tapping or dragging it never switches tabs. Dragging the bar
 * towards the center of the screen makes it follow the finger; the bar content
 * fades out while a card anchored to the same screen edge fades in and slides
 * out of that edge. The gesture can be stopped, pulled back or completed, and
 * the opened card can be pulled back towards its edge to dismiss it.
 * Only the card navigates: tapping a row switches the tab (including the
 * refresh when it is already focused), tapping outside or a row closes the card.
 *
 * The card is portaled inside SafeAreaView, but on Android the bottom inset is
 * often 0 while the gesture indicator or the 3-button bar still paints over
 * the window. The last row always keeps a gap under it, and the scrollport is
 * bounded so a large system font can still reach that row.
 */
export const ExpandableTabBar = (props: Props) => {
  const { config, theme, ...tabBarProps } = props as any
  const { state, navigation, descriptors, jumpTo } = tabBarProps
  const isBottom = config?.isBottomTabs !== false
  const { height: windowHeight } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const anim = useRef(new Animated.Value(0)).current
  const [cardHeight, setCardHeight] = useState(0)
  const [contentHeight, setContentHeight] = useState(0)
  const [portalHeight, setPortalHeight] = useState(windowHeight)
  const [isOpen, setIsOpen] = useState(false)
  const { labelSize, labelLine, rowHeight } = navSheetRowMetrics(PixelRatio.getFontScale() || 1)
  const bottomCover = isBottom
    ? sheetBottomCover({
        windowHeight,
        screenHeight: Dimensions.get('screen').height,
        insetBottom: insets.bottom,
        fallbackBar: Platform.OS === 'android' ? ANDROID_NAV_BAR_FALLBACK : 0,
      })
    : 0
  const scrollMax = navSheetScrollMax(portalHeight || windowHeight, bottomCover)
  const needsScroll = contentHeight > scrollMax + 1

  // px the finger has to travel to fully reveal the card
  const openDistance = Math.max(1, cardHeight || Math.round(windowHeight * 0.4))
  // px the card has to move to be hidden behind its screen edge
  const hideOffset = cardHeight || windowHeight

  const getToward = (v: number) => (isBottom ? -v : v)

  const progress = anim.interpolate({
    inputRange: [0, openDistance],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  })

  const animateTo = useCallback(
    (toOpen: boolean) => {
      anim.stopAnimation()
      Animated.timing(anim, {
        toValue: toOpen ? openDistance : 0,
        duration: ANIM_DURATION,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setIsOpen(toOpen)
        }
      })
    },
    [anim, openDistance],
  )

  const close = useCallback(() => {
    setIsOpen(false)
    anim.stopAnimation()
    Animated.timing(anim, {
      toValue: 0,
      duration: ANIM_DURATION,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [anim])

  useEffect(() => {
    if (!isOpen) {
      return
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close()
      return true
    })
    return () => sub.remove()
  }, [isOpen, close])

  // bar gesture: tap opens, drag follows the finger and snaps open / closed
  const barGesture = Gesture.Race(
    Gesture.Tap()
      .runOnJS(true)
      .onEnd((_event, success) => {
        if (success) {
          anim.setValue(0)
          setIsOpen(false)
          animateTo(true)
        }
      }),
    Gesture.Pan()
      .runOnJS(true)
      .onStart(() => {
        anim.stopAnimation()
        anim.setValue(0)
        setIsOpen(false)
      })
      .onUpdate(e => {
        const d = Math.max(0, Math.min(getToward(e.translationY), openDistance))
        anim.setValue(d)
      })
      .onEnd(e => {
        const d = Math.max(0, Math.min(getToward(e.translationY), openDistance))
        const v = getToward(e.velocityY)
        animateTo(d >= openDistance * OPEN_RATIO || v > OPEN_VELOCITY)
      }),
  )

  // card gesture: pull the opened card back towards its edge to dismiss it
  const cardGesture = Gesture.Pan()
    .runOnJS(true)
    .onStart(() => anim.stopAnimation())
    .onUpdate(e => {
      const edge = -getToward(e.translationY)
      anim.setValue(Math.min(openDistance, Math.max(0, openDistance - edge)))
    })
    .onEnd(e => {
      const edge = -getToward(e.translationY)
      const v = -getToward(e.velocityY)
      if (edge > openDistance * 0.4 || v > OPEN_VELOCITY) {
        close()
      } else {
        animateTo(true)
      }
    })

  const onPressRow = route => {
    close()
    // Emit tabPress so the existing per-view listeners refresh the target when
    // it is already focused (mirrors a normal tab press).
    navigation.emit({ type: 'tabPress', target: route.key })
    if (typeof jumpTo === 'function') {
      jumpTo(route.key)
    } else {
      navigation.navigate(route.name)
    }
  }

  const navOpacity = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })
  const navTranslateY = isBottom ? Animated.multiply(anim, -1) : anim
  const backdropOpacity = progress.interpolate({ inputRange: [0, 1], outputRange: [0, 0.5] })
  const cardOpacity = progress.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0, 1] })
  const cardTranslateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [isBottom ? hideOffset : -hideOffset, 0],
  })
  const cardBackground = overlay(8, theme.colors.surface)

  return (
    <>
      <GestureDetector gesture={barGesture}>
        <Animated.View style={{ opacity: navOpacity, transform: [{ translateY: navTranslateY }] }}>
          {/* The bar is display-only: its own touches are disabled so it never switches tabs. */}
          <View pointerEvents={'none'}>
            <MaterialTopTabBar {...tabBarProps} />
          </View>
        </Animated.View>
      </GestureDetector>
      <Portal>
        <View
          style={StyleSheet.absoluteFill}
          pointerEvents={isOpen ? 'auto' : 'none'}
          onLayout={e => {
            const next = e.nativeEvent.layout.height
            if (next > 0) setPortalHeight(next)
          }}>
          <Animated.View
            pointerEvents={'none'}
            style={[StyleSheet.absoluteFill, tabBarStyles.backdrop, { opacity: backdropOpacity }]}
          />
          <View
            pointerEvents={'box-none'}
            style={[tabBarStyles.pressArea, isBottom ? tabBarStyles.alignBottom : tabBarStyles.alignTop]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={close} />
            <Animated.View
              onLayout={e => setCardHeight(e.nativeEvent.layout.height)}
              style={[
                tabBarStyles.card,
                isBottom ? tabBarStyles.cardBottom : tabBarStyles.cardTop,
                { backgroundColor: cardBackground, opacity: cardOpacity },
                { transform: [{ translateY: cardTranslateY }] },
              ]}>
              <View
                style={[
                  tabBarStyles.cardInner,
                  isBottom ? tabBarStyles.cardBottom : tabBarStyles.cardTop,
                  { backgroundColor: cardBackground },
                  isBottom && bottomCover > 0 ? { paddingBottom: bottomCover } : null,
                ]}>
                {isBottom && (
                  <GestureDetector gesture={cardGesture}>
                    <View style={tabBarStyles.handleArea}>
                      <View style={tabBarStyles.grabber} />
                    </View>
                  </GestureDetector>
                )}
                <ScrollView
                  bounces={false}
                  nestedScrollEnabled
                  scrollEnabled
                  showsVerticalScrollIndicator={needsScroll}
                  onContentSizeChange={(_w, h) => setContentHeight(h)}
                  style={[tabBarStyles.cardScroll, { maxHeight: scrollMax }]}
                  contentContainerStyle={tabBarStyles.cardContent}>
                  {state.routes.map((route, index) => {
                    const options = descriptors[route.key]?.options || {}
                    const focused = state.index === index
                    const icon =
                      typeof options.tabBarLabel === 'function'
                        ? options.tabBarLabel({ focused, color: theme.colors.text })
                        : null
                    const title = options.title || route.name
                    return (
                      <TouchableRipple
                        key={route.key}
                        rippleColor={theme.colors.ripple}
                        onPress={() => onPressRow(route)}
                        style={[
                          tabBarStyles.row,
                          {
                            height: rowHeight,
                            backgroundColor: focused ? theme.colors.row : theme.colors.transparent,
                            borderColor: focused ? theme.colors.primary : theme.colors.transparent,
                          },
                        ]}>
                        <View style={tabBarStyles.rowInner}>
                          <View style={tabBarStyles.rowIcon}>{icon}</View>
                          <Text
                            allowFontScaling={false}
                            numberOfLines={1}
                            style={[
                              tabBarStyles.rowLabel,
                              {
                                color: theme.colors.text,
                                fontSize: labelSize,
                                lineHeight: labelLine,
                              },
                            ]}>
                            {title}
                          </Text>
                        </View>
                      </TouchableRipple>
                    )
                  })}
                </ScrollView>
                {!isBottom && (
                  <GestureDetector gesture={cardGesture}>
                    <View style={tabBarStyles.handleArea}>
                      <View style={tabBarStyles.grabber} />
                    </View>
                  </GestureDetector>
                )}
              </View>
            </Animated.View>
          </View>
        </View>
      </Portal>
    </>
  )
}
