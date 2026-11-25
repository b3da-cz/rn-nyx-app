import React from 'react'
import { MailView } from '../view'

export const Mail = ({ navigation, route }) => {
  const { shareId, composeUsername, composeAt } = route?.params || {}
  return <MailView navigation={navigation} shareId={shareId} composeUsername={composeUsername} composeAt={composeAt} />
}
