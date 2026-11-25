import type { GalleryEntry, GalleryImage } from '../store/gallery'
import { openGallery } from '../store/galleryActions'
import type { AppDispatch } from '../store/store'

export function showGallery(
  dispatch: AppDispatch,
  navigation: { push: (name: 'gallery', params: { galleryId: string }) => void },
  entry: Omit<GalleryEntry, 'ratings'>,
  tappedImage?: Partial<Pick<GalleryImage, 'id' | 'src' | 'url'>>,
) {
  const galleryId = dispatch(openGallery(entry, tappedImage))
  if (galleryId) navigation.push('gallery', { galleryId })
}
