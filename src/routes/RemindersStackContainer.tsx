import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useTheme, NavOptions, discussionScreenOptions } from '../lib'
import { CustomReminderList, Discussion, LlmAssistant, Reminders } from '../routes'

const RemindersStack = createNativeStackNavigator()

export const RemindersStackContainer = () => {
  const theme = useTheme()
  return (
    <RemindersStack.Navigator initialRouteName={'reminders'} screenOptions={NavOptions.screenOptions(theme)}>
      <RemindersStack.Screen name={'reminders'} component={Reminders} options={{ headerShown: false }} />
      <RemindersStack.Screen name={'customReminderList'} component={CustomReminderList} options={discussionScreenOptions} />
      <RemindersStack.Screen name={'discussion'} component={Discussion} options={discussionScreenOptions} />
      <RemindersStack.Screen name={'llm'} component={LlmAssistant} options={discussionScreenOptions} />
    </RemindersStack.Navigator>
  )
}
