import React from 'react'
import { FAB } from 'react-native-paper'
import type { Theme } from '../lib/Theme'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectSettings } from '../store/settings'
import { readFilterButtonStyles as styles } from './discussionControlStyles'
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
