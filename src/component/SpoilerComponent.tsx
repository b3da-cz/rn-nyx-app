import React, { useState } from 'react'
import { ScrollView } from 'react-native'
import { Dialog, Portal, Text } from 'react-native-paper'
import { useTheme } from '../lib'
import { selectTextSelectionEnabled } from '../store/settings'
import { useAppSelector } from '../store/hooks'
import { postBodyStyles } from './postBodyStyles'

export const SpoilerComponent = ({ text }) => {
  const [isVisible, setIsVisible] = useState(false)
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = useTheme()
  const selectable = useAppSelector(selectTextSelectionEnabled)
  return (
    <Text>
      {isVisible && (
        <Portal>
          <Dialog visible={isVisible} onDismiss={() => setIsVisible(false)}>
            <Dialog.ScrollArea style={postBodyStyles.spoilerScrollArea}>
              <ScrollView>
                <Text
                  selectable={selectable}
                  style={{
                    padding: blocks.large,
                    fontSize: fontSizes.p,
                  }}>
                  {text}
                </Text>
              </ScrollView>
            </Dialog.ScrollArea>
          </Dialog>
        </Portal>
      )}
      <Text onPress={() => setIsVisible(true)} style={{ fontSize: fontSizes.p, color: colors.link }}>
        {`SPOILER `}
      </Text>
    </Text>
  )
}
