import { StackActions } from '@react-navigation/native'
import { navigationRef } from '../lib/navigationRef'

export function navigateToFeed(tab: 'mailStack' | 'notificationsStack', params?: { shareId: string }) {
  if (!navigationRef.isReady()) return
  navigationRef.dispatch(StackActions.popTo('tabs', {
    screen: tab,
    params: { screen: tab === 'mailStack' ? 'mail' : 'notifications', params },
  }))
}
