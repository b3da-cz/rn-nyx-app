export const rippleDurations = { fast: 140, slow: 420 } as const
export const rippleSpeeds = ['default', 'fast', 'slow'] as const
export type RippleSpeed = (typeof rippleSpeeds)[number]

export const rippleOpacityOptions = [5, 10, 20, 30, 40, 50] as const
export type RippleOpacity = (typeof rippleOpacityOptions)[number]

export const normalizeRippleSpeed = (value: unknown): RippleSpeed =>
  rippleSpeeds.find(speed => speed === value) ?? 'default'

export const normalizeRippleOpacity = (value: unknown): RippleOpacity | null =>
  value === 0 ? rippleOpacityOptions[0] : rippleOpacityOptions.find(option => option === value) ?? null
