import React, { useLayoutEffect, useMemo } from 'react'
import { ScrollView, StatusBar, StyleSheet, ToastAndroid, View } from 'react-native'
import Clipboard from '@react-native-clipboard/clipboard'
import { FAB, Provider as PaperProvider } from 'react-native-paper'
import {
  androidStackBottomInset,
  ComponentExamplesComponent,
  FormRowSelectComponent,
  SafeBottom,
  SectionHeaderComponent,
  StackHeaderComponent,
} from '../component'
import {
  exportTheme,
  t,
  IBMColorPalette,
  ThemeOptions,
  useTheme,
} from '../lib'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectSettings } from '../store/settings'
import { saveSettings } from '../store/settingsActions'
import { useSessionClient } from '../lib/SessionClientContext'
import { RippleSettingsRows } from '../component/ripple/RippleSettingsRows'
import { usePaperRipple } from '../component/ripple/usePaperRippleTheme'

export function ThemeView({ navigation }: { navigation?: any }) {
  const nyx = useSessionClient()
  const theme = useTheme()
  const appRipple = usePaperRipple()
  const paperTheme = useMemo(() => ({ ...theme, appRipple }), [theme, appRipple])
  const { theme: selectedTheme, themeOptions } = useAppSelector(selectSettings)
  const dispatch = useAppDispatch()

  useLayoutEffect(() => {
    navigation?.setOptions?.({ header: props => <StackHeaderComponent {...props} theme={theme} /> })
  }, [navigation, theme])

  const copyTheme = () => {
    Clipboard.setString(exportTheme(themeOptions))
    ToastAndroid.showWithGravity(t('coppied'), ToastAndroid.LONG, ToastAndroid.BOTTOM)
  }

  const setThemeOption = <Key extends keyof ThemeOptions,>(key: Key, value: ThemeOptions[Key]) => {
    void dispatch(saveSettings(current => ({
      themeOptions: { ...current.themeOptions, [key]: value },
    })))
  }

  const palette = ['blue', 'cyan', 'coolGray', 'green', 'magenta', 'purple', 'red', 'teal']
  const fontSizes = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]
  const backgroundStyle = { backgroundColor: theme.colors.background }
  const pickerGroupStyle = { minHeight: theme.metrics.blocks.rowDiscussion + 33 }
  return (
    <PaperProvider theme={paperTheme}>
      <View style={[styles.screen, backgroundStyle]}>
        <StatusBar
          backgroundColor={theme.colors.background}
          barStyle={theme.dark ? 'light-content' : 'dark-content'}
        />
        <ScrollView style={backgroundStyle}>
          <View style={pickerGroupStyle}>
            <View style={styles.pickerRow}>
              <View style={styles.themeColumn}>
                <SectionHeaderComponent title={t('profile.theme')} backgroundColor={theme.colors.surface} />
                <FormRowSelectComponent
                  value={t(`profile.${selectedTheme}`)}
                  onSelect={value => dispatch(saveSettings({ theme: value }))}
                  options={[
                    { value: 'system', label: t('profile.system') },
                    { value: 'dark', label: t('profile.dark') },
                    { value: 'light', label: t('profile.light') },
                  ]}
                  width={theme.metrics.screen.width / 3}
                />
              </View>
              <View style={styles.themeColumn}>
                <SectionHeaderComponent title={t('profile.fontSize')} backgroundColor={theme.colors.surface} />
                <FormRowSelectComponent
                  value={`${themeOptions.baseFontSize}`}
                  onSelect={size => setThemeOption('baseFontSize', Number(size))}
                  options={fontSizes.map(s => ({ value: `${s}` }))}
                  width={theme.metrics.screen.width / 3}
                />
              </View>
              <View style={styles.themeColumn}>
                <SectionHeaderComponent title={t('profile.padding')} backgroundColor={theme.colors.surface} />
                <FormRowSelectComponent
                  value={`${themeOptions.baseBlockSize}`}
                  onSelect={size => setThemeOption('baseBlockSize', Number(size))}
                  options={fontSizes.map(s => ({ value: `${s}` }))}
                  width={theme.metrics.screen.width / 3}
                />
              </View>
            </View>
          </View>
          <View style={[pickerGroupStyle, styles.colorGroup]}>
            <View style={styles.pickerRow}>
              <View style={styles.colorColumn}>
                <SectionHeaderComponent title={`${t('profile.color')} A`} backgroundColor={theme.colors.primary} />
                <FormRowSelectComponent
                  value={`${themeOptions.primaryColor}`}
                  onSelect={c => setThemeOption('primaryColor', c)}
                  options={palette.map(c => ({ value: `${c}`, color: IBMColorPalette[`${c}60`] }))}
                  width={theme.metrics.screen.width / 5}
                />
              </View>
              <View style={styles.colorColumn}>
                <SectionHeaderComponent title={`${t('profile.color')} B`} backgroundColor={theme.colors.secondary} />
                <FormRowSelectComponent
                  value={`${themeOptions.secondaryColor}`}
                  onSelect={c => setThemeOption('secondaryColor', c)}
                  options={palette.map(c => ({ value: `${c}`, color: IBMColorPalette[`${c}60`] }))}
                  width={theme.metrics.screen.width / 5}
                />
              </View>
              <View style={styles.colorColumn}>
                <SectionHeaderComponent title={`${t('profile.color')} C`} backgroundColor={theme.colors.tertiary} />
                <FormRowSelectComponent
                  value={`${themeOptions.tertiaryColor}`}
                  onSelect={c => setThemeOption('tertiaryColor', c)}
                  options={palette.map(c => ({ value: `${c}`, color: IBMColorPalette[`${c}60`] }))}
                  width={theme.metrics.screen.width / 5}
                />
              </View>
              <View style={styles.colorColumn}>
                <SectionHeaderComponent title={`${t('profile.color')} D`} backgroundColor={theme.colors.surface} />
                <FormRowSelectComponent
                  value={`${
                    (themeOptions.surfaceColor) || 'transparent'
                  }`}
                  onSelect={c => setThemeOption('surfaceColor', c === 'transparent' ? undefined : c)}
                  options={[
                    { value: 'transparent' },
                    { value: 'black', color: 'black' },
                    { value: 'white', color: 'gray' },
                    ...palette.map(c => ({ value: `${c}`, color: IBMColorPalette[`${c}60`] })),
                  ]}
                  width={theme.metrics.screen.width / 5}
                />
              </View>
              <View style={styles.colorColumn}>
                <SectionHeaderComponent title={`${t('profile.color')} E`} backgroundColor={theme.colors.surface} />
                <FormRowSelectComponent
                  value={`${
                    (themeOptions.backgroundColor) || 'default'
                  }`}
                  onSelect={c => setThemeOption('backgroundColor', c === 'default' ? undefined : c)}
                  options={[
                    { value: 'default' },
                    ...Object.keys(IBMColorPalette).map(c => ({
                      value: `${c}`,
                      color: c === 'white' ? 'gray' : IBMColorPalette[`${c}`],
                    })),
                  ]}
                  width={theme.metrics.screen.width / 5}
                />
              </View>
            </View>
          </View>
          <RippleSettingsRows />
          <ComponentExamplesComponent nyx={nyx} />
        </ScrollView>
        <SafeBottom min={androidStackBottomInset}>
          {insetBottom => (
            <FAB
              style={[styles.exportButton, { bottom: insetBottom, backgroundColor: theme.colors.primary }]}
              icon={'export'}
              visible={true}
              onPress={copyTheme}
            />
          )}
        </SafeBottom>
        <SafeBottom>
          {bottom =>
            bottom > 0 ? (
              <View
                pointerEvents="none"
                style={[styles.bottomInset, backgroundStyle, { bottom: -bottom, height: bottom }]}
              />
            ) : null
          }
        </SafeBottom>
      </View>
    </PaperProvider>
  )
}

const styles = StyleSheet.create({
  screen: { height: '100%' },
  pickerRow: { flexDirection: 'row' },
  themeColumn: { width: '33.333%' },
  colorGroup: { marginTop: 10 },
  colorColumn: { width: '20%' },
  exportButton: { position: 'absolute', margin: 16, right: 0 },
  bottomInset: { position: 'absolute', left: 0, right: 0 },
})
