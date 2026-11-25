import React, { useEffect, useLayoutEffect, useState } from 'react'
import { Image, StyleSheet, View } from 'react-native'
import { Text, TouchableRipple } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import {
  fetchImageByteLength,
  formatImageSizeKb,
  getImageSize,
  hasLoadedImageUrl,
  isImageCached,
  isImageDownloadOff,
  isImageDownloadUnlimited,
  rememberLoadedImageUrl,
  shouldSkipImageDownload,
  subscribeLoadedImageUrls,
  useTheme,
} from '../lib'
import { ImageLoaderComponent } from './ImageLoaderComponent'
import { selectSettings } from '../store/settings'
import { useAppSelector } from '../store/hooks'

type Props = {
  src: string
  width?: number
  height?: number
  useExactSize?: boolean
  isCoverResizeMode?: boolean
  skipDownload?: boolean
  byteLength?: number | null
  onPress: Function
}
export const ImageComponent = ({
  src,
  width,
  height,
  useExactSize,
  isCoverResizeMode,
  skipDownload,
  byteLength,
  onPress,
}: Props) => {
  const maxKb = useAppSelector(state => selectSettings(state).imageDownloadMaxKb)
  const fileTimeoutMs = useAppSelector(state => selectSettings(state).imageFileTimeoutMs)
  const sizeTimeoutMs = useAppSelector(state => selectSettings(state).imageSizeTimeoutMs)
  const [blocked, setBlocked] = useState(() => {
    if (skipDownload === false || hasLoadedImageUrl(src)) {
      return false
    }
    return !!skipDownload || isImageDownloadOff(maxKb) || !isImageDownloadUnlimited(maxKb)
  })
  const [imgWidth, setImgWidth] = useState(width || 0)
  const [imgHeight, setImgHeight] = useState(height || 0)
  const [isLoaded, setIsLoaded] = useState(() => hasLoadedImageUrl(src))
  const [sizeLabel, setSizeLabel] = useState(() => formatImageSizeKb(byteLength))
  const markLoaded = () => {
    rememberLoadedImageUrl(src)
    setIsLoaded(true)
  }
  const handleLoad = (event?: any) => {
    const srcW = event?.nativeEvent?.source?.width
    const srcH = event?.nativeEvent?.source?.height
    if (!isCoverResizeMode && srcW > 0 && srcH > 0) {
      if (width) {
        const nextHeight = srcH * (width / srcW)
        setImgWidth(width)
        if (Math.abs(nextHeight - imgHeight) > 1) {
          setImgHeight(nextHeight)
        }
      } else if (height) {
        setImgWidth(srcW * (height / srcH))
        setImgHeight(height)
      }
    }
    markLoaded()
  }

  useEffect(() => {
    return subscribeLoadedImageUrls(() => {
      if (hasLoadedImageUrl(src)) {
        setBlocked(false)
      }
    })
  }, [src])

  useEffect(() => {
    let cancelled = false
    const show = () => {
      if (!cancelled) {
        setBlocked(false)
      }
    }
    const decide = async () => {
      if (skipDownload === false || hasLoadedImageUrl(src)) {
        show()
        return
      }
      if (await isImageCached(src)) {
        show()
        return
      }
      if (hasLoadedImageUrl(src)) {
        show()
        return
      }
      if (skipDownload || isImageDownloadOff(maxKb)) {
        if (!cancelled) {
          setBlocked(true)
        }
        const known = formatImageSizeKb(byteLength)
        if (known) {
          if (!cancelled) {
            setSizeLabel(known)
          }
          return
        }
        const bytes = await fetchImageByteLength(src, fileTimeoutMs)
        if (!cancelled) {
          setSizeLabel(formatImageSizeKb(bytes))
        }
        return
      }
      if (isImageDownloadUnlimited(maxKb)) {
        if (!cancelled) {
          setBlocked(false)
        }
        return
      }
      const bytes = await fetchImageByteLength(src, fileTimeoutMs)
      if (!cancelled) {
        setBlocked(hasLoadedImageUrl(src) ? false : shouldSkipImageDownload(bytes, maxKb))
        setSizeLabel(formatImageSizeKb(bytes))
      }
    }
    decide()
    return () => {
      cancelled = true
    }
  }, [byteLength, fileTimeoutMs, maxKb, skipDownload, src])

  useLayoutEffect(() => {
    let cancelled = false
    try {
      if (blocked) {
        const w = width || 300
        setImgWidth(w)
        setImgHeight(w * (2 / 3))
        return
      }
      if (useExactSize && width && height) {
        setImgWidth(width)
        setImgHeight(height)
      } else {
        getImageSize(src, sizeTimeoutMs)
          .then(({ width: natW, height: natH }) => {
            if (cancelled || !(natW > 0) || !(natH > 0)) {
              return
            }
            if (width) {
              setImgWidth(width)
              setImgHeight(natH * (width / natW))
            } else if (height) {
              setImgWidth(natW * (height / natH))
              setImgHeight(height)
            } else {
              setImgWidth(natW)
              setImgHeight(natH)
            }
          })
          .catch(() => {})
      }
    } catch (e) {
      setImgWidth(width || 300)
      setImgHeight((width || 300) / 2.5)
    }
    return () => {
      cancelled = true
    }
  }, [blocked, sizeTimeoutMs, height, src, useExactSize, width])

  const {
    colors,
    roundness,
    metrics: { blocks, fontSizes },
  } = useTheme()
  const placeholderHeight = imgHeight || (imgWidth ? imgWidth * (2 / 3) : 200)
  const boxHeight = blocked ? placeholderHeight : imgHeight || placeholderHeight
  return (
    <TouchableRipple
      rippleColor={colors.ripple}
      style={{
        width: imgWidth + 2 * blocks.medium,
        height: boxHeight + 2 * blocks.medium,
        overflow: 'hidden',
        borderRadius: roundness,
      }}
      onPress={() => onPress()}
    >
      <View
        style={{
          width: imgWidth,
          height: boxHeight,
          margin: blocks.medium,
          borderRadius: roundness,
          overflow: 'hidden',
          backgroundColor: blocked ? colors.card : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {blocked ? (
          <>
            <Icon name="image" size={Math.min(48, Math.max(24, imgWidth / 8))} color={colors.disabled} />
            {!!sizeLabel && (
              <Text
                style={{
                  position: 'absolute',
                  top: 6,
                  right: 8,
                  color: sizeLabel.overMb ? colors.error : colors.disabled,
                  fontSize: fontSizes.small,
                  fontWeight: sizeLabel.overMb ? 'bold' : 'normal',
                }}
              >
                {sizeLabel.text}
              </Text>
            )}
          </>
        ) : (
          <>
            <Image
              style={{
                backgroundColor: 'transparent',
                width: imgWidth,
                height: boxHeight,
              }}
              resizeMode={isCoverResizeMode ? 'cover' : 'contain'}
              source={{ uri: src }}
              fadeDuration={0}
              onLoad={handleLoad}
              onLoadEnd={markLoaded}
            />
            {!isLoaded && (
              <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
                <ImageLoaderComponent />
              </View>
            )}
          </>
        )}
      </View>
    </TouchableRipple>
  )
}
