import { StyleSheet } from 'react-native'

export const ratingPromptStyles = StyleSheet.create({
  title: { fontWeight: '700', flex: 1 },
  message: { lineHeight: 22, opacity: 0.9 },
  actions: { flexDirection: 'column', alignItems: 'stretch' },
})

export const supportViewStyles = StyleSheet.create({
  screen: { flex: 1 },
  description: { lineHeight: 22 },
  availableProduct: { borderLeftWidth: 3, opacity: 1 },
  unavailableProduct: { borderLeftWidth: 0, opacity: 0.5 },
  productRow: { minHeight: 44 },
  productIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  productDetails: { flex: 1 },
  productName: { fontWeight: '700' },
  productDescription: { marginTop: 2 },
  priceButton: { height: 32, borderRadius: 0, alignItems: 'center', justifyContent: 'center', minWidth: 74 },
  price: { fontWeight: 'bold' },
})
