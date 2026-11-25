import messaging from '@react-native-firebase/messaging'
import type { Nyx } from './Nyx'

// Same app id subscribeForFCM already sends. unregisterFromFCM requires it as the second argument.
export const FCM_APP_ID = 'Nnn'

export const requestFcmRegistration = async (nyx: Nyx, isCurrent = () => true) => {
  try {
    await messaging().requestPermission() // POST_NOTIFICATIONS runtime prompt on Android 13+
    const fcmToken = await messaging().getToken()
    if (!isCurrent()) return
    const result = await nyx.api.subscribeForFCM(fcmToken, FCM_APP_ID)
    return { fcmToken, isFCMSubscribed: !result.error }
  } catch (e) {
    console.warn(e)
  }
}

export const requestFcmRemoval = async (nyx: Nyx) => {
  try {
    const fcmToken = await messaging().getToken()
    await nyx.api.unregisterFromFCM(fcmToken, FCM_APP_ID)
    return { isFCMSubscribed: false }
  } catch (e) {
    console.warn(e)
  }
}

export const subscribeFCM = onMessage => {
  try {
    let active = true
    const client = messaging()
    const processMessage = (message, isForegroundMsg = false) => {
      if (active && message && message.data) {
        // console.warn(message, isForegroundMsg)
        onMessage && typeof onMessage === 'function'
          ? onMessage({
              isForegroundMsg,
              type: message.data.type,
              discussionId: message.data.discussion_id,
              postId: message.data.post_id,
              title: message.notification.title,
              body: message.notification.body,
            })
          : null
      }
    }
    const stopOpened = client.onNotificationOpenedApp(async message => {
      processMessage(message)
    })
    const stopForeground = client.onMessage(message => {
      processMessage(message, true)
    })
    void client.getInitialNotification().then(message => {
      processMessage(message)
    }).catch(() => undefined)
    return () => {
      active = false
      stopOpened()
      stopForeground()
    }
  } catch (e) {
    console.warn(e)
  }
  return null
}
