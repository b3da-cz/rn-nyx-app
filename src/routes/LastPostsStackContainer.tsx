import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useTheme, NavOptions, discussionScreenOptions } from '../lib'
import { Discussion, LastPosts, LlmAssistant } from '../routes'

const LastPostsStack = createNativeStackNavigator()

export const LastPostsStackContainer = () => {
  const theme = useTheme()
  return (
    <LastPostsStack.Navigator initialRouteName={'last'} screenOptions={NavOptions.screenOptions(theme)}>
      <LastPostsStack.Screen name={'last'} component={LastPosts} options={{ headerShown: false }} />
      <LastPostsStack.Screen name={'discussion'} component={Discussion} options={discussionScreenOptions} />
      <LastPostsStack.Screen name={'llm'} component={LlmAssistant} options={discussionScreenOptions} />
    </LastPostsStack.Navigator>
  )
}
