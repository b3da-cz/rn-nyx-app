import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useTheme, NavOptions, discussionScreenOptions } from '../lib'
import { Discussion, LlmAssistant, Search } from '../routes'

const SearchStack = createNativeStackNavigator()

export const SearchStackContainer = () => {
  const theme = useTheme()
  return (
    <SearchStack.Navigator initialRouteName={'search'} screenOptions={NavOptions.screenOptions(theme)}>
      <SearchStack.Screen name={'search'} component={Search} options={{ headerShown: false }} />
      <SearchStack.Screen name={'discussion'} component={Discussion} options={discussionScreenOptions} />
      <SearchStack.Screen name={'llm'} component={LlmAssistant} options={discussionScreenOptions} />
    </SearchStack.Navigator>
  )
}
