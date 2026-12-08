import React, { useEffect, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { Badge, TouchableRipple } from 'react-native-paper'
import { FoodPictogramComponent } from './FoodPictogramComponent'
import { IapService, Styling, SUPPORT_PRODUCTS, SupportProduct, Theme } from '../lib'
import { purchasedSupportItemsStyles as styles } from './purchasedSupportItemsStyles'

type Props = {
  navigation: any
  theme: Theme
}

export const PurchasedSupportItemsComponent: React.FC<Props> = ({ navigation, theme }) => {
  const [purchases, setPurchases] = useState<Record<string, number>>({})

  const loadPurchases = async () => {
    try {
      const items = await IapService.syncPurchasesIfNeeded()
      setPurchases(items || {})
    } catch (e) {
      // ignore
    }
  }

  useEffect(() => {
    loadPurchases()
    const unsubscribe = navigation?.addListener ? navigation.addListener('focus', loadPurchases) : undefined
    return () => {
      unsubscribe?.()
    }
  }, [navigation])

  const purchasedList = SUPPORT_PRODUCTS.map(product => ({
    product,
    count: purchases[product.sku] || 0,
  })).filter(item => item.count > 0)

  if (purchasedList.length === 0) {
    return null
  }

  return (
    <TouchableRipple
      rippleColor={theme.colors.ripple}
      onPress={() => navigation?.push?.('support')}
      style={[
        styles.strip,
        {
          backgroundColor: theme.colors.surface,
          marginBottom: theme.metrics.blocks.small,
          height: theme.metrics.blocks.rowDiscussion,
        },
      ]}>
      <View style={[styles.row, { paddingHorizontal: theme.metrics.blocks.medium }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}>
          {purchasedList.map(({ product, count }) => (
            <View
              key={product.sku}
              style={[Styling.groups.flexCentered, styles.item, { marginRight: theme.metrics.blocks.large + 6 }]}>
              <View style={[Styling.groups.flexCentered, styles.icon]}>
                <FoodPictogramComponent name={product.icon} color={theme.colors.primary} size={20} />
                {count > 1 && (
                  <Badge
                    visible={true}
                    size={14}
                    allowFontScaling={false}
                    style={[styles.badge, { backgroundColor: theme.colors.tertiary, color: theme.colors.text }]}>
                    {count}
                  </Badge>
                )}
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
    </TouchableRipple>
  )
}
