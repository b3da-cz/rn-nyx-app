import React from 'react'
import { View } from 'react-native'
import { Badge } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import { useTheme } from '../lib/Theme'
import { useAppSelector } from '../store/hooks'
import { selectUnreadMail, selectUnreadNotifications } from '../store/unreadCounts'
import { tabBarStyles, UNREAD_BADGE_SIZE } from './tabBarStyles'

export const NotificationIconComponent = ({ color, isMail = false }) => {
  const { colors } = useTheme()
  const unreadCount = useAppSelector(isMail ? selectUnreadMail : selectUnreadNotifications)
  return (
    <View>
      {unreadCount > 0 && (
        <Badge
          visible={true}
          size={UNREAD_BADGE_SIZE}
          allowFontScaling={false}
          style={[tabBarStyles.unreadBadge, { backgroundColor: isMail ? colors.secondary : colors.primary }]}>
          {unreadCount}
        </Badge>
      )}
      <Icon name={isMail ? 'mail' : 'activity'} size={14} color={color} />
    </View>
  )
}
