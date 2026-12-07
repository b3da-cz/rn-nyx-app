import React, { FC } from 'react'
import { Image, StyleSheet, View } from 'react-native'
import { Text } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import { SharedData, Theme } from '../lib'

type Props = {
  sharedData: SharedData
  theme?: Theme
}

const formatSize = (b?: number) =>
  !b ? '' : b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1048576).toFixed(1)} MB`

export const SharePreviewBox: FC<Props> = ({ sharedData, theme }) => {
  const colors = theme?.colors || ({} as any)
  const isVideo = sharedData.file?.type?.startsWith('video/') || /\.(mp4|mov|m4v|webm)$/i.test(sharedData.file?.name || '')
  const hasThumb = Boolean(
    sharedData.file?.thumbnailUri ||
      sharedData.file?.type?.startsWith('image/') ||
      /\.(jpe?g|png|webp|gif)$/i.test(sharedData.file?.name || ''),
  )
  const thumbUri = sharedData.file?.thumbnailUri || sharedData.file?.uri

  return (
    <View
      style={[
        styles.preview,
        { backgroundColor: colors.background || '#161719', borderLeftColor: colors.primary || '#d32f2f' },
      ]}>
      {sharedData.type === 'file' ? (
        <View style={styles.fileRow}>
          {hasThumb && thumbUri ? (
            <View style={[styles.fileIcon, styles.thumbnailFrame]}>
              <Image
                source={{ uri: thumbUri }}
                style={[styles.thumbnail, { backgroundColor: colors.surface }]}
                resizeMode="cover"
              />
              {isVideo && (
                <View style={styles.videoOverlay}>
                  <Icon name="play" size={16} color="#fff" />
                </View>
              )}
            </View>
          ) : (
            <Icon
              name={isVideo ? 'video' : 'file'}
              size={24}
              color={colors.primary || '#d32f2f'}
              style={styles.fileIcon}
            />
          )}
          <View style={styles.fileDetails}>
            <Text numberOfLines={1} style={[styles.fileName, { color: colors.text }]}>
              {sharedData.file?.name}
            </Text>
            {!!sharedData.file?.size && (
              <Text style={[styles.fileSize, { color: colors.disabled }]}>
                {formatSize(sharedData.file?.size)}
              </Text>
            )}
          </View>
        </View>
      ) : (
        <Text numberOfLines={3} style={[styles.sharedText, { color: colors.text }]}>
          {sharedData.text}
        </Text>
      )}
    </View>
  )
}

const THUMBNAIL_RADIUS = 2

const styles = StyleSheet.create({
  preview: { borderLeftWidth: 3, borderRadius: 0, padding: 10, marginBottom: 12 },
  fileRow: { flexDirection: 'row', alignItems: 'center' },
  fileIcon: { marginRight: 10 },
  thumbnailFrame: { position: 'relative' },
  thumbnail: { width: 48, height: 48, borderRadius: THUMBNAIL_RADIUS },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: THUMBNAIL_RADIUS,
  },
  fileDetails: { flex: 1 },
  fileName: { fontWeight: 'bold', fontSize: 13 },
  fileSize: { fontSize: 11, marginTop: 2 },
  sharedText: { fontSize: 13, lineHeight: 18 },
})
