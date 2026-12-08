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

export const llmFormRowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
    position: 'relative',
    overflow: 'hidden',
  },
  label: { flexShrink: 0 },
  controls: { flexDirection: 'row', alignItems: 'center' },
  shrink: { flexShrink: 1 },
  progressTrack: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  progressHeight: { height: 2 },
})

export const llmSegmentedRowStyles = StyleSheet.create({
  row: { flexDirection: 'row', borderLeftWidth: 3 },
  segment: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  label: { textAlign: 'center' },
})
