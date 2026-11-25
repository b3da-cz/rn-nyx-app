import React from 'react'
import { SearchView } from '../view'

export const Search = ({ navigation }) => {
  return (
    <SearchView
      navigation={navigation}
      onNavigation={({ discussionId, postId }) => navigation.push('discussion', { discussionId, postId })}
      onUserSelected={username =>
        navigation.navigate('mailStack', {
          screen: 'mail',
          params: { composeUsername: username, composeAt: Date.now() },
        })
      }
    />
  )
}
