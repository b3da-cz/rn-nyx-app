import React, { useEffect, useRef } from 'react'
import { galleryRemoved, selectGallery } from '../store/gallery'
import { rateGalleryImage, returnFromGallery, viewGalleryImage } from '../store/galleryActions'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { ImageModal } from '../view/ImageModal'

export function Gallery({ navigation, route }) {
  const dispatch = useAppDispatch()
  const id = route.params?.galleryId
  const entry = useAppSelector(state => selectGallery(state, id))
  const currentIndex = useRef(entry?.imgIndex ?? 0)

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', () => {
      dispatch(returnFromGallery(id, currentIndex.current))
    })
    return () => {
      unsubscribe()
      dispatch(galleryRemoved(id))
    }
  }, [dispatch, id, navigation])

  if (!entry) return null
  return (
    <ImageModal
      images={entry.images}
      imgIndex={entry.imgIndex}
      ratings={entry.ratings}
      onIndexChange={index => {
        currentIndex.current = index
        dispatch(viewGalleryImage(id, index))
      }}
      onRate={(index, vote) => dispatch(rateGalleryImage(id, index, vote))}
      onExit={() => navigation.goBack()}
    />
  )
}
