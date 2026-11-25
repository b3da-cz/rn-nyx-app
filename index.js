/**
 * @format
 */

import 'react-native-gesture-handler'
import { AppRegistry } from 'react-native'
import { enableScreens } from 'react-native-screens'
import App from './App'
import { name as appName } from './app.json'
import { bugfender as bugfenderKey } from './keys.json'
import { setJSExceptionHandler, setNativeExceptionHandler } from 'react-native-exception-handler'
import { Bugfender } from '@bugfender/rn-bugfender'
import { getApps } from '@react-native-firebase/app'
import messaging from '@react-native-firebase/messaging'

if (bugfenderKey) {
  Bugfender.init({ appKey: bugfenderKey, overrideConsoleMethods: false, printToConsole: false })
}

let inExceptionHandler = false
const exceptionhandler = (error, isFatal) => {
  if (inExceptionHandler) return
  inExceptionHandler = true
  try {
    const errorMsg = error?.stack || error?.message || String(error)
    if (isFatal) {
      Bugfender.fatal('ERROR_FATAL', errorMsg)
    } else {
      Bugfender.error('ERROR', errorMsg)
    }
  } catch (_) {
  } finally {
    inExceptionHandler = false
  }
}
setJSExceptionHandler(exceptionhandler, true)
setNativeExceptionHandler(exceptionString => {
  Bugfender.error('ERROR_NATIVE', exceptionString)
})

if (getApps().some(app => app.name === '[DEFAULT]')) {
  messaging().setBackgroundMessageHandler(async () => {})
}

enableScreens()

AppRegistry.registerComponent(appName, () => App)
