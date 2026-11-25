import { createNavigationContainerRef, StackActions } from '@react-navigation/native'

export const navigationRef = createNavigationContainerRef<any>()

export function pushRootScreen(name: string, params?: object) {
  if (!navigationRef.isReady()) return
  const rootKey = navigationRef.getRootState()?.key
  if (rootKey) navigationRef.dispatch({ ...StackActions.push(name, params), target: rootKey })
}
