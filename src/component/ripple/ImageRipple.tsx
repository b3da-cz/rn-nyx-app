import React from 'react'
import { TouchableRipple } from 'react-native-paper'
import { useTheme } from '../../lib/Theme'
import { useAppSelector } from '../../store/hooks'
import { selectSettings } from '../../store/settings'

type Props = Omit<React.ComponentProps<typeof TouchableRipple>, 'rippleColor'>

export function ImageRipple(props: Props) {
  const { colors } = useTheme()
  const enabled = useAppSelector(state => selectSettings(state).isImageRippleEnabled)
  return <TouchableRipple {...props} rippleColor={enabled ? colors.ripple : 'transparent'} />
}
