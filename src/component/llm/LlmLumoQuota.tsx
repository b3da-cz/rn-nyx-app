import React from 'react'
import { View } from 'react-native'
import { Text } from 'react-native-paper'
import { lumoQuotaBarRatio, lumoQuotaPercentLabel, t, useTheme } from '../../lib'
import { useLumoQuota } from './useLumoQuota'
import { llmLumoQuotaStyles as styles } from './llmLumoQuotaStyles'

type Props = {
  modelId?: string
}

export const LlmLumoQuota: React.FC<Props> = ({ modelId }) => {
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = useTheme()
  const snapshot = useLumoQuota(true, modelId)

  const rows = [
    {
      key: 'rpd',
      label: t('profile.llm.lumoRpd') || 'Požadavky za den',
      used: snapshot.rpdUsed,
      max: snapshot.rpdMax,
    },
    {
      key: 'rpm',
      label: t('profile.llm.lumoRpm') || 'Požadavky za minutu',
      used: snapshot.rpmUsed,
      max: snapshot.rpmMax,
    },
  ]

  return (
    <>
      {rows.map(row => {
        const ratio = row.max > 0 ? row.used / row.max : 0
        const fill = ratio >= 0.85 ? colors.error : ratio >= 0.6 ? colors.accent : colors.primary
        return (
          <View
            key={row.key}
            style={[
              styles.row,
              { backgroundColor: colors.surface, marginBottom: blocks.small, paddingHorizontal: blocks.medium },
            ]}>
            <View style={styles.summary}>
              <Text numberOfLines={1} style={[styles.label, { color: colors.faded, fontSize: fontSizes.small }]}>
                {row.label}
              </Text>
              <Text style={[styles.count, { color: colors.text, fontSize: fontSizes.small }]}>
                {`${row.used} / ${row.max}`}
              </Text>
              <Text style={[styles.percent, { color: fill, fontSize: fontSizes.small }]}>
                {lumoQuotaPercentLabel(row.used, row.max)}
              </Text>
            </View>
            <View style={[styles.track, { backgroundColor: colors.background }]}>
              <View
                style={[styles.fill, { width: `${lumoQuotaBarRatio(row.used, row.max) * 100}%`, backgroundColor: fill }]}
              />
            </View>
          </View>
        )
      })}
    </>
  )
}
