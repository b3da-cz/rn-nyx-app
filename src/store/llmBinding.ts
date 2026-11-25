import { getLlmHistory, subscribeLlmHistory } from '../lib/LlmHistory'
import { LlmQueue, type LlmPendingTask, type LlmQueueItem } from '../lib/LlmQueue'
import { llmHistoryChanged, llmQueueChanged, llmStreamChanged, llmTaskCompleted } from './llm'
import { selectIsSignedIn, type SessionRuntime } from './session'
import type { AppDispatch, RootState } from './store'

function queueItem(task: LlmPendingTask): LlmQueueItem {
  const { id, startedAt, discussionId, discussionTitle, modelId, modelName, dateFrom, dateTo, postCount,
    prompt, status, error, provider, ttlMs } = task
  return { id, startedAt, discussionId, discussionTitle, modelId, modelName, dateFrom, dateTo, postCount,
    prompt, status, error, provider, ttlMs }
}

export const bindLlmQueue = (refreshHistory = false) =>
  (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    const client = runtime.client
    if (!client || !selectIsSignedIn(getState())) return
    if (runtime.stopLlm) {
      if (refreshHistory) void getLlmHistory()
      return
    }
    const current = () => runtime.client === client && selectIsSignedIn(getState())
    const stopQueue = LlmQueue.subscribe(tasks => { if (current()) dispatch(llmQueueChanged(tasks.map(queueItem))) })
    const stopStream = LlmQueue.onStream((id, stream) => { if (current()) dispatch(llmStreamChanged({ id, stream })) })
    const stopComplete = LlmQueue.onTaskCompleted((task, answer, history) => {
      if (current()) dispatch(llmTaskCompleted({ id: task.id, answer, history }))
    })
    const stopHistory = subscribeLlmHistory(history => { if (current()) dispatch(llmHistoryChanged(history)) })
    runtime.stopLlm = () => {
      stopQueue()
      stopStream()
      stopComplete()
      stopHistory()
      LlmQueue.reset()
    }
    void LlmQueue.init()
    void getLlmHistory()
  }

export const withLlmSession = <T>(operation: () => T) =>
  (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    if (!runtime.client || !selectIsSignedIn(getState())) return
    dispatch(bindLlmQueue())
    return operation()
  }
