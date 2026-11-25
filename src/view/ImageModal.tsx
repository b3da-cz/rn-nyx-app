import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Easing, StyleSheet, Text, ToastAndroid, TouchableOpacity, View } from 'react-native'
import Icon from 'react-native-vector-icons/Feather'
import FA from 'react-native-vector-icons/FontAwesome'
import ImageViewer from 'react-native-image-zoom-viewer'
import RNFetchBlob from 'react-native-blob-util'
import Share from 'react-native-share'
import Clipboard from '@react-native-clipboard/clipboard'
import { ImageLoaderComponent } from '../component'
import { fetchImageByteLength, formatImageSizeKb, rememberLoadedImageUrl, t } from '../lib'
import type { GalleryImage } from '../store/gallery'
import { useAppSelector } from '../store/hooks'
import { selectSettings } from '../store/settings'

type Props = {
  images: GalleryImage[]
  imgIndex: number
  ratings: Record<string, string>
  onExit: () => void
  onIndexChange: (index: number) => void
  onRate: (index: number, vote: 'positive' | 'negative') => Promise<void>
}

const mimeFromUrl = (url: string) => {
  const path = (url || '').split('?')[0].split('#')[0]
  const ext = path.split('.').pop()?.toLowerCase()
  switch (ext) {
    case 'png':
      return { type: 'image/png', ext: 'png' }
    case 'gif':
      return { type: 'image/gif', ext: 'gif' }
    case 'webp':
      return { type: 'image/webp', ext: 'webp' }
    default:
      return { type: 'image/jpeg', ext: 'jpg' }
  }
}

const isPositiveRating = (rating?: string | null) => !!rating && `${rating}`.includes('positive')
const isNegativeRating = (rating?: string | null) => !!rating && `${rating}`.includes('negative')

const CHROME_FADE_OUT_MS = 360
const CHROME_FADE_IN_MS = 170

export const ImageModal = ({ images, imgIndex, ratings, onExit, onIndexChange, onRate }: Props) => {
  const imageTimeout = useAppSelector(state => selectSettings(state).imageFileTimeoutMs)
  const sharing = useRef(false)
  const ratingLock = useRef(false)
  // ImageViewer mutates its image objects while rendering.
  const urls = useMemo(() => images.map(image => ({ ...image })), [images])
  const index = urls.length ? Math.min(Math.max(0, imgIndex || 0), urls.length - 1) : 0
  const [currentIndex, setCurrentIndex] = useState(index)
  const [sizeLabel, setSizeLabel] = useState(() => formatImageSizeKb(urls[index]?.byteLength))
  const chromeOn = useRef(true)
  const [chromeInteractive, setChromeInteractive] = useState(true)
  const chromeOpacity = useRef(new Animated.Value(1)).current

  const toggleChrome = () => {
    const next = !chromeOn.current
    chromeOn.current = next
    setChromeInteractive(next)
    Animated.timing(chromeOpacity, {
      toValue: next ? 1 : 0,
      duration: next ? CHROME_FADE_IN_MS : CHROME_FADE_OUT_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }

  useEffect(() => {
    const img = urls[currentIndex]
    rememberLoadedImageUrl(img?.url || img?.src)
    const known = formatImageSizeKb(img?.byteLength)
    if (known) {
      setSizeLabel(known)
      return
    }
    let cancelled = false
    setSizeLabel(null)
    fetchImageByteLength(img?.url || img?.src, imageTimeout).then(bytes => {
      if (!cancelled) {
        setSizeLabel(formatImageSizeKb(bytes))
      }
    })
    return () => {
      cancelled = true
    }
  }, [imageTimeout, currentIndex, urls])

  const setIndex = (i?: number) => {
    const next = urls.length ? Math.min(Math.max(0, i || 0), urls.length - 1) : 0
    setCurrentIndex(next)
    onIndexChange(next)
  }

  const rateImage = async (imageIndex: number, vote: 'positive' | 'negative') => {
    if (ratingLock.current) return
    ratingLock.current = true
    try {
      await onRate(imageIndex, vote)
    } catch (e) {
      console.warn(e)
    } finally {
      ratingLock.current = false
    }
  }

  const copyUrl = (url?: string) => {
    if (!url) {
      return
    }
    const href = url.startsWith('//') ? `https:${url}` : url
    Clipboard.setString(href)
    ToastAndroid.show(t('coppied'), ToastAndroid.SHORT)
  }

  const share = async (url?: string) => {
    if (!url || sharing.current) {
      return
    }
    sharing.current = true
    try {
      const href = url.startsWith('//') ? `https:${url}` : url
      const hinted = mimeFromUrl(href)
      const resp = await RNFetchBlob.fetch('GET', href, { Accept: 'image/*' })
      const status = resp.info()?.status
      if (status < 200 || status >= 300) {
        throw new Error(`download ${status}`)
      }
      const headerType = `${resp.info()?.headers?.['Content-Type'] || resp.info()?.headers?.['content-type'] || ''}`
      const type = headerType.split(';')[0].trim() || hinted.type
      const ext = type.includes('png')
        ? 'png'
        : type.includes('gif')
        ? 'gif'
        : type.includes('webp')
        ? 'webp'
        : hinted.ext
      const dest = `${RNFetchBlob.fs.dirs.CacheDir}/nnn-share-${Date.now()}.${ext}`
      await RNFetchBlob.fs.writeFile(dest, resp.base64(), 'base64')
      await Share.open({
        url: dest.startsWith('file://') ? dest : `file://${dest}`,
        type,
        filename: `nnn.${ext}`,
        failOnCancel: false,
      })
    } catch (e: any) {
      const msg = e?.message || `${e}`
      if (!/user did not share|not share|cancel/i.test(msg)) {
        ToastAndroid.show(msg, ToastAndroid.LONG)
      }
    } finally {
      sharing.current = false
    }
  }

  return (
    <View style={styles.root}>
      <ImageViewer
        key={`${index}-${urls.length}-${urls[index]?.url || ''}`}
        imageUrls={urls}
        index={index}
        doubleClickInterval={300}
        onChange={i => setIndex(i)}
        onClick={() => toggleChrome()}
        onSave={img => share(img)}
        loadingRender={() => (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ImageLoaderComponent size={12} />
          </View>
        )}
        menuContext={{ saveToLocal: t('share'), cancel: t('cancel') }}
        renderIndicator={() => <View />}
        renderHeader={i => {
          const imageIndex = typeof i === 'number' ? i : currentIndex
          const shown = urls[imageIndex]
          const rating = shown?.postId == null ? shown?.myRating : ratings[String(shown.postId)] ?? shown.myRating
          const showRate = shown?.postId != null && shown.canBeRated !== false
          const page = imageIndex + 1
          return (
            <Animated.View
              style={[styles.header, { opacity: chromeOpacity }]}
              pointerEvents={chromeInteractive ? 'box-none' : 'none'}
            >
              <View style={styles.meta} pointerEvents="none">
                {urls.length > 0 && (
                  <Text style={styles.countText}>
                    {page}/{urls.length}
                  </Text>
                )}
                {!!sizeLabel && (
                  <Text style={[styles.sizeText, sizeLabel.overMb && styles.sizeTextOverMb]}>{sizeLabel.text}</Text>
                )}
              </View>
              {showRate && (
                <TouchableOpacity
                  style={styles.headerBtn}
                  accessibilityRole="button"
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  onPress={() => rateImage(imageIndex, 'positive')}
                >
                  {isPositiveRating(rating) ? (
                    <FA name="thumbs-up" size={22} color="green" />
                  ) : (
                    <Icon name="thumbs-up" size={22} color="green" />
                  )}
                </TouchableOpacity>
              )}
              {showRate && (
                <TouchableOpacity
                  style={styles.headerBtn}
                  accessibilityRole="button"
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  onPress={() => rateImage(imageIndex, 'negative')}
                >
                  {isNegativeRating(rating) ? (
                    <FA name="thumbs-down" size={22} color="red" />
                  ) : (
                    <Icon name="thumbs-down" size={22} color="red" />
                  )}
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.headerBtn}
                accessibilityRole="button"
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                onPress={() => copyUrl(shown?.url)}
              >
                <Icon name="link" size={22} color="#ccc" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.headerBtn}
                accessibilityRole="button"
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                onPress={() => share(shown?.url)}
              >
                <Icon name="share" size={24} color="#ccc" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.headerBtn}
                accessibilityRole="button"
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                onPress={() => onExit()}
              >
                <Icon name="x" size={24} color="#ccc" />
              </TouchableOpacity>
            </Animated.View>
          )
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 99,
    elevation: 99,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingTop: 8,
    paddingRight: 8,
    alignItems: 'center',
  },
  meta: {
    position: 'absolute',
    top: 8,
    left: 8,
    alignItems: 'flex-start',
  },
  sizeText: {
    color: '#ccc',
    fontSize: 13,
    marginTop: 2,
  },
  countText: {
    color: '#fff',
    fontSize: 16,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 0.5 },
    textShadowRadius: 0,
  },
  sizeTextOverMb: {
    color: '#f44336',
    fontWeight: 'bold',
  },
  headerBtn: {
    padding: 10,
  },
})
