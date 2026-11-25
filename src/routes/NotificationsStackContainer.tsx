import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useTheme, NavOptions, discussionScreenOptions } from '../lib'
import { Discussion, LlmAssistant, Notifications } from '../routes'

const NotificationsStack = createNativeStackNavigator()

export const NotificationsStackContainer = () => {
  const theme = useTheme()
  return (
    <NotificationsStack.Navigator
      initialRouteName={'notifications'}
      screenOptions={NavOptions.screenOptions(theme)}>
      <NotificationsStack.Screen name={'notifications'} component={Notifications} options={{ headerShown: false }} />
      <NotificationsStack.Screen name={'discussion'} component={Discussion} options={discussionScreenOptions} />
      <NotificationsStack.Screen name={'llm'} component={LlmAssistant} options={discussionScreenOptions} />
    </NotificationsStack.Navigator>
  )
}
