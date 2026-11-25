import { createContext, Context } from 'react'
import type { Theme } from './Theme'
import { Nyx } from './Nyx'
import { initialSettings, type AppSettings } from '../settings/config'
import type { AppDispatch } from '../store/store'

export type MainContextConfig = AppSettings

type MainContext = {
  nyx?: Nyx
  config: MainContextConfig
  filters: string[]
  blockedUsers: string[]
  theme: Theme | any
  refs: any
  settingsDispatch?: AppDispatch
}

export function isTextSelectionEnabled(config?: { isTextSelectionEnabled?: boolean } | null) {
  return config?.isTextSelectionEnabled !== false
}

export function isPostMarkdownEnabled(config?: { isPostMarkdownEnabled?: boolean } | null) {
  return config?.isPostMarkdownEnabled !== false
}

export const MainContext: Context<MainContext> = createContext<MainContext>({
  nyx: undefined,
  config: initialSettings,
  filters: [],
  blockedUsers: [],
  theme: {},
  refs: {},
})
