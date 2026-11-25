import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { StackHeaderComponent } from '../component'
import { useTheme, NavOptions, discussionScreenOptions, t } from '../lib'
import { Discussion, EventCreate, EventTimeline, Events, LlmAssistant } from '../routes'

const EventsStack = createNativeStackNavigator()

export const EventsStackContainer = () => {
  const theme = useTheme()
  return (
    <EventsStack.Navigator initialRouteName={'events'} screenOptions={NavOptions.screenOptions(theme)}>
      <EventsStack.Screen name={'events'} component={Events} options={{ headerShown: false }} />
      <EventsStack.Screen
        name={'eventCreate'}
        component={EventCreate}
        options={{
          title: t('events.create'),
          gestureEnabled: false,
          fullScreenGestureEnabled: false,
          header: props => <StackHeaderComponent {...props} theme={theme} />,
        }}
      />
      <EventsStack.Screen
        name={'eventTimeline'}
        component={EventTimeline}
        options={{
          title: t('events.timeline'),
          header: props => <StackHeaderComponent {...props} theme={theme} />,
        }}
      />
      <EventsStack.Screen name={'discussion'} component={Discussion} options={discussionScreenOptions} />
      <EventsStack.Screen name={'llm'} component={LlmAssistant} options={discussionScreenOptions} />
    </EventsStack.Navigator>
  )
}
