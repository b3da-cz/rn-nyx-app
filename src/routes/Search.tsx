import React from 'react'
import { SearchView } from '../view'

export const Search = ({ navigation }) => {
  return (
    <SearchView
      onNavigation={({ discussionId, postId }) => navigation.push('discussion', { discussionId, postId })}
      onImages={(images, imgIndex, onViewImage) =>
        navigation.navigate('gallery', {
          images,
          imgIndex,
          onViewImage,
        })
      }
      onUserSelected={username =>
        navigation.navigate('mailStack', {
          screen: 'mail',
          params: { composeUsername: username, composeAt: Date.now() },
        })
      }
    />
  )
}
