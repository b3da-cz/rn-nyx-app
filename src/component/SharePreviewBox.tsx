import React, { FC } from 'react'
import { Image, View } from 'react-native'
import { Text } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import { SharedData, Theme } from '../lib'
import { messageAttachmentStyles, sharePreviewStyles as styles } from './messageAttachmentStyles'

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
        <View style={messageAttachmentStyles.fileRow}>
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
