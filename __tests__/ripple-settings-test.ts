import { Storage } from '../src/lib/Storage'
import { withAlpha } from '../src/lib/Palette'
import { initialSettings } from '../src/settings/config'
import { createAppStore } from '../src/store/store'
import { hydrateSettings, saveSettings } from '../src/store/settingsActions'

jest.mock('@react-navigation/native', () => ({}))

const defaults = { rippleSpeed: 'default', rippleOpacity: null, isImageRippleEnabled: true }

it('keeps the existing ripple appearance when loading settings without ripple preferences', async () => {
  await Storage.setConfig({})
  const store = createAppStore()
  await expect(store.dispatch(hydrateSettings())).resolves.toMatchObject(defaults)
})

it('persists ripple preferences, including the minimum opacity, across startup', async () => {
  await Storage.setConfig({})
  const store = createAppStore()
  await store.dispatch(hydrateSettings())
  const preferences = { rippleSpeed: 'slow', rippleOpacity: 5, isImageRippleEnabled: false } as const
  await store.dispatch(saveSettings(preferences))

  const restarted = createAppStore()
  await expect(restarted.dispatch(hydrateSettings())).resolves.toMatchObject(preferences)
})

it('migrates the former zero opacity preference to five percent', async () => {
  await Storage.setConfig({ ...initialSettings, rippleOpacity: 0 })
  const store = createAppStore()
  await expect(store.dispatch(hydrateSettings())).resolves.toMatchObject({ rippleOpacity: 5 })
  await expect(Storage.getConfig()).resolves.toMatchObject({ rippleOpacity: 5 })
})

it('sets the new opacity on an already translucent navigation ripple color', () => {
  expect(withAlpha('rgba(1, 2, 3, 0.4)', 0.2)).toBe('rgba(1, 2, 3, 0.2)')
  expect(withAlpha('rgb(1, 2, 3)', 0)).toBe('rgba(1, 2, 3, 0)')
})
