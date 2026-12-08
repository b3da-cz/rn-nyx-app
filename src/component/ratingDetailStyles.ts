import { StyleSheet } from 'react-native'

export const ratingDetailStyles = StyleSheet.create({
  ratings: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    flexWrap: 'wrap',
  },
})

export const ratingDetailDialogStyles = StyleSheet.create({
  dialogContent: { paddingLeft: 5, paddingRight: 5 },
  ratingsList: { marginVertical: 5 },
  rating: { paddingHorizontal: 5, paddingVertical: 10, width: 45, textAlign: 'right' },
})
