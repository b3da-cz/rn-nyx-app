import { StyleSheet } from 'react-native'

export const TEMPLATE_ACTION_SIZE = 36

export const llmPromptTemplateStyles = StyleSheet.create({
  scrollArea: { paddingLeft: 5, paddingRight: 5 },
  templateList: { marginVertical: 5 },
  nameInput: { flex: 1, height: TEMPLATE_ACTION_SIZE },
  actionButton: {
    width: TEMPLATE_ACTION_SIZE,
    height: TEMPLATE_ACTION_SIZE,
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderRadius: 0,
    borderWidth: 0,
  },
  templateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TEMPLATE_ACTION_SIZE,
    borderLeftWidth: 3,
    borderColor: 'transparent',
  },
  dragHandle: { width: TEMPLATE_ACTION_SIZE, height: TEMPLATE_ACTION_SIZE },
  templateButton: { flex: 1 },
})
