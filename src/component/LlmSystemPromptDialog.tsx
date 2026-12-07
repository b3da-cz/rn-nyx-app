import React, { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, SafeAreaView, ScrollView, StyleSheet, TextInput, View } from 'react-native'
import { IconButton, Text } from 'react-native-paper'
import { ButtonComponent } from './ButtonComponent'
import { FormRowToggleComponent } from './FormRowToggleComponent'
import { DEFAULT_LLM_SYSTEM_PROMPT, t, useTheme } from '../lib'
import { llmDialogStyles } from './llm/llmDialogStyles'

type Props = {
  isVisible: boolean
  initialPrompt?: string
  isGlobal?: boolean
  showGlobalToggle?: boolean
  onToggleGlobal?: (val: boolean) => void
  onSave: (prompt: string, saveAsDefault?: boolean) => void
  onCancel: () => void
}

export const LlmSystemPromptDialog: React.FC<Props> = ({
  isVisible,
  initialPrompt,
  isGlobal,
  showGlobalToggle,
  onToggleGlobal,
  onSave,
  onCancel,
}) => {
  const theme = useTheme()
  const {
    colors,
    metrics: { blocks, fontSizes },
  } = theme

  const [prompt, setPrompt] = useState(initialPrompt || DEFAULT_LLM_SYSTEM_PROMPT)
  const [saveAsDefault, setSaveAsDefault] = useState(!!isGlobal)

  useEffect(() => {
    if (isVisible) {
      setPrompt(initialPrompt?.trim() ? initialPrompt : DEFAULT_LLM_SYSTEM_PROMPT)
      setSaveAsDefault(!!isGlobal)
    }
  }, [isVisible, initialPrompt, isGlobal])

  if (!isVisible) {
    return null
  }

  const handleReset = () => {
    setPrompt(DEFAULT_LLM_SYSTEM_PROMPT)
  }

  const handleSave = () => {
    onSave(prompt.trim(), saveAsDefault)
  }

  return (
    <Modal visible={isVisible} animationType="slide" transparent={false} onRequestClose={onCancel}>
      <SafeAreaView style={[llmDialogStyles.fill, { backgroundColor: colors.background }]}>
        <View style={llmDialogStyles.header}>
          <IconButton
            icon={'arrow-left'}
            size={25}
            style={llmDialogStyles.backButton}
            color={colors.primary}
            rippleColor={colors.ripple}
            onPress={onCancel}
          />
          <Text
            numberOfLines={1}
            style={[llmDialogStyles.title, { fontSize: fontSizes.p + 2, marginHorizontal: blocks.large }]}>
            {t('llm.systemPrompt') || 'Systémový prompt'}
          </Text>
        </View>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={llmDialogStyles.fill}>
          <ScrollView keyboardShouldPersistTaps="handled" style={llmDialogStyles.fill}>
            {(showGlobalToggle || onToggleGlobal !== undefined) && (
              <FormRowToggleComponent
                label={t('llm.globalPromptToggle') || 'Uložit jako výchozí'}
                value={saveAsDefault}
                onChange={val => setSaveAsDefault(!!val)}
              />
            )}

            <View style={{ paddingHorizontal: blocks.medium, paddingVertical: blocks.small }}>
              <Text style={[styles.helpText, { color: colors.faded, fontSize: fontSizes.small }]}>
                {t('llm.systemPromptHelp') || 'Určuje chování modelu. Pro funkční odkazy na příspěvky zachovej formát:'}
              </Text>
              <Text style={[styles.linkExample, { color: colors.primary, fontSize: fontSizes.small }]}>
                {'[@autor](https://nyx.cz/discussion/{discussion_id}/id/{post_id})'}
              </Text>
            </View>

            <TextInput
              value={prompt}
              onChangeText={setPrompt}
              multiline
              numberOfLines={10}
              placeholder={t('llm.systemPromptPlaceholder') || 'Zadej systémový prompt...'}
              placeholderTextColor={colors.faded}
              selectionColor={colors.primary}
              style={[styles.promptInput, { marginHorizontal: blocks.medium, fontSize: fontSizes.p, color: colors.text }]}
            />

            <View style={[styles.actions, { marginTop: blocks.large }]}>
              <ButtonComponent
                label={t('llm.systemPromptDefault') || 'Výchozí'}
                color={colors.faded}
                fontSize={fontSizes.p}
                width={'33%'}
                onPress={handleReset}
              />
              <ButtonComponent
                label={t('cancel')}
                color={colors.faded}
                fontSize={fontSizes.p}
                width={'33%'}
                onPress={onCancel}
              />
              <ButtonComponent
                label={t('confirm')}
                color={colors.accent}
                fontSize={fontSizes.p}
                width={'34%'}
                onPress={handleSave}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  helpText: { lineHeight: 18 },
  linkExample: { marginTop: 2 },
  promptInput: { minHeight: 180, textAlignVertical: 'top' },
  actions: { flexDirection: 'row' },
})
