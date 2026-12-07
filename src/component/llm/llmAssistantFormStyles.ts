import { StyleSheet } from 'react-native'

export const PROMPT_SAVE_BUTTON_SIZE = 28

export const llmAssistantFormStyles = StyleSheet.create({
  postSelectionRow: { minHeight: 40 },
  postSelectionFill: { flex: 1 },
  promptActions: { flexDirection: 'row' },
  promptInput: { minHeight: 80, maxHeight: 200, textAlignVertical: 'top' },
  savePrompt: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: PROMPT_SAVE_BUTTON_SIZE,
    height: PROMPT_SAVE_BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
})
