import React from 'react'
import { StyleSheet } from 'react-native'
import { FAB } from 'react-native-paper'
import type { Theme } from '../lib/Theme'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectSettings } from '../store/settings'
import { toggleReadOnLists } from './listPreferences'

export function ReadFilterButton({ theme }: { theme: Theme }) {
  const dispatch = useAppDispatch()
  const enabled = useAppSelector(state => selectSettings(state).isUnreadToggleEnabled)
  const showingRead = useAppSelector(state => selectSettings(state).isShowingReadOnLists)
  if (!enabled) return null
  return (
    <FAB
      small
      tvParallaxProperties={undefined}
      style={[styles.button, { backgroundColor: theme.colors.background }]}
      color={showingRead ? theme.colors.text : theme.colors.accent}
      icon={showingRead ? 'star-outline' : 'star'}
      visible
      onPress={() => { void dispatch(toggleReadOnLists()) }}
    />
  )
}

const styles = StyleSheet.create({
  button: { position: 'absolute', margin: 16, right: 0, top: 0, opacity: 0.75 },
})
