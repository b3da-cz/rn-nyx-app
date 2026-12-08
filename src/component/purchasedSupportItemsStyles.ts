import { StyleSheet } from 'react-native'

export const purchasedSupportItemsStyles = StyleSheet.create({
  strip: {
    width: '100%',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
  },
  item: { height: '100%' },
  icon: {
    width: 22,
    height: 22,
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -8,
    fontSize: 9,
    fontWeight: 'bold',
    lineHeight: 14,
  },
})
