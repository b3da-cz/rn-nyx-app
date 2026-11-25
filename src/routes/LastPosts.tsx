import React from 'react'
import { LastPostsView } from '../view'

export const LastPosts = ({ navigation }) => {
  return (
    <LastPostsView
      navigation={navigation}
      onImages={(images, imgIndex, onViewImage) =>
        navigation.navigate('gallery', {
          images,
          imgIndex,
          onViewImage,
        })
      }
    />
  )
}
