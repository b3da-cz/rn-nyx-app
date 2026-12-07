import { StyleSheet } from 'react-native'

export const ANSWER_DOCK_MARGIN = 8

export const llmAssistantViewStyles = StyleSheet.create({
  fill: { flex: 1 },
  header: { minHeight: 50 },
  backButton: { marginLeft: 10 },
  rights: { alignItems: 'flex-end' },
  answerDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingBottom: ANSWER_DOCK_MARGIN,
    zIndex: 2,
  },
  postPicker: { ...StyleSheet.absoluteFillObject, zIndex: 5 },
})
