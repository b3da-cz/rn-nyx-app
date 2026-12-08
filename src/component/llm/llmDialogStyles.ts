import { StyleSheet } from 'react-native'

export const llmDialogStyles = StyleSheet.create({
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', height: 50 },
  backButton: { marginLeft: 10 },
  title: { flex: 1 },
})

export const llmSystemPromptStyles = StyleSheet.create({
  helpText: { lineHeight: 18 },
  linkExample: { marginTop: 2 },
  promptInput: { minHeight: 180, textAlignVertical: 'top' },
  actions: { flexDirection: 'row' },
})
