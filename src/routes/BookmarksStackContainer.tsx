import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useTheme, NavOptions, discussionScreenOptions } from '../lib'
import { Bookmarks, Discussion, LlmAssistant } from '../routes'

const BookmarksStack = createNativeStackNavigator()

export const BookmarksStackContainer = () => {
  const theme = useTheme()
  return (
    <BookmarksStack.Navigator initialRouteName={'bookmarks'} screenOptions={NavOptions.screenOptions(theme)}>
      <BookmarksStack.Screen name={'bookmarks'} component={Bookmarks} options={{ headerShown: false }} />
      <BookmarksStack.Screen name={'discussion'} component={Discussion} options={discussionScreenOptions} />
      <BookmarksStack.Screen name={'llm'} component={LlmAssistant} options={discussionScreenOptions} />
    </BookmarksStack.Navigator>
  )
}
