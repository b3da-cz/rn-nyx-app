import React from 'react'
import { View } from 'react-native'
import { Badge } from 'react-native-paper'
import Icon from 'react-native-vector-icons/Feather'
import { useTheme } from '../lib/Theme'
import { useAppSelector } from '../store/hooks'
import { selectUnreadMail, selectUnreadNotifications } from '../store/unreadCounts'

export const NotificationIconComponent = ({ color, isMail = false }) => {
  const { colors } = useTheme()
  const unreadCount = useAppSelector(isMail ? selectUnreadMail : selectUnreadNotifications)
  return (
    <View>
      {unreadCount > 0 && (
        <Badge
          visible={true}
          size={15}
          allowFontScaling={false}
          style={{
            position: 'absolute',
            top: -10,
            right: -10,
            backgroundColor: isMail ? colors.secondary : colors.primary,
            fontSize: 9,
            lineHeight: 15,
          }}>
          {unreadCount}
        </Badge>
      )}
      <Icon name={isMail ? 'mail' : 'activity'} size={14} color={color} />
    </View>
  )
}
