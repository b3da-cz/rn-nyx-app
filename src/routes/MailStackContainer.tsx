import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useTheme, NavOptions, discussionScreenOptions } from '../lib'
import { Discussion, LlmAssistant, Mail } from '../routes'

const MailStack = createNativeStackNavigator()

export const MailStackContainer = () => {
  const theme = useTheme()
  return (
    <MailStack.Navigator initialRouteName={'mail'} screenOptions={NavOptions.screenOptions(theme)}>
      <MailStack.Screen name={'mail'} component={Mail} options={{ headerShown: false }} />
      <MailStack.Screen name={'discussion'} component={Discussion} options={discussionScreenOptions} />
      <MailStack.Screen name={'llm'} component={LlmAssistant} options={discussionScreenOptions} />
    </MailStack.Navigator>
  )
}
