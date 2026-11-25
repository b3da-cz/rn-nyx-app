import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { shallowEqual } from 'react-redux'
import { initialSettings } from '../settings/config'
import type { RootState } from './store'

const initialState = {
  config: initialSettings,
  filters: [] as string[],
  blockedUsers: [] as string[],
}

const settings = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    configLoaded(state, { payload }: PayloadAction<typeof initialSettings>) {
      const previousTheme = state.config.themeOptions
      if (shallowEqual(previousTheme, payload.themeOptions)) {
        state.config = { ...payload, themeOptions: previousTheme }
      } else {
        state.config = payload
      }
    },
    filtersLoaded(state, { payload }: PayloadAction<Pick<typeof initialState, 'filters' | 'blockedUsers'>>) {
      state.filters = payload.filters
      state.blockedUsers = payload.blockedUsers
    },
  },
})

export const { configLoaded, filtersLoaded } = settings.actions
export const settingsReducer = settings.reducer
export const selectSettings = (state: RootState) => state.settings.config
export const selectFilters = (state: RootState) => state.settings.filters
export const selectBlockedUsers = (state: RootState) => state.settings.blockedUsers
export const selectTextSelectionEnabled = (state: RootState) => selectSettings(state).isTextSelectionEnabled !== false
