import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { LlmHistoryItem } from '../lib/LlmHistory'
import type { LlmQueueItem, LlmTaskStream } from '../lib/LlmQueue'
import { sessionPhaseChanged } from './session'
import type { RootState } from './store'

type LlmState = {
  tasks: LlmQueueItem[]
  streams: Record<string, LlmTaskStream>
  latestTasks: Record<string, string>
  answers: Record<string, string>
  history: LlmHistoryItem[]
}

const initialState: LlmState = { tasks: [], streams: {}, latestTasks: {}, answers: {}, history: [] }
const discussionKey = (id: string | number) => `discussion:${id}`

const llm = createSlice({
  name: 'llm',
  initialState,
  reducers: {
    llmQueueChanged: (state, { payload: tasks }: PayloadAction<LlmQueueItem[]>) => {
      const previous = new Map(state.tasks.map(task => [task.id, task]))
      const pending = new Set(tasks.filter(task => task.status === 'pending').map(task => task.id))
      Object.keys(state.streams).forEach(id => {
        if (!pending.has(id)) delete state.streams[id]
      })
      // Snapshots are newest first. Process prior tasks first so the latest attempt wins.
      for (const task of [...tasks].reverse()) {
        if (task.status !== 'pending' || previous.get(task.id)?.status === 'pending') continue
        const key = discussionKey(task.discussionId)
        state.latestTasks[key] = task.id
        delete state.answers[key]
      }
      state.tasks = tasks
    },
    llmStreamChanged: (state, { payload: { id, stream } }: PayloadAction<{ id: string; stream: LlmTaskStream }>) => {
      if (state.tasks.some(task => task.id === id && task.status === 'pending')) state.streams[id] = stream
    },
    llmTaskCompleted: (state, { payload: { id, answer, history } }: PayloadAction<{
      id: string
      answer: LlmHistoryItem
      history: LlmHistoryItem[]
    }>) => {
      if (!state.tasks.some(task => task.id === id && task.status === 'pending')) return
      state.tasks = state.tasks.filter(task => task.id !== id)
      delete state.streams[id]
      state.history = history
      const key = discussionKey(answer.discussionId)
      if (state.latestTasks[key] === id) state.answers[key] = answer.id
    },
    llmHistoryChanged: (state, { payload }: PayloadAction<LlmHistoryItem[]>) => {
      state.history = payload
      const items = new Set(payload.map(item => item.id))
      Object.keys(state.answers).forEach(key => {
        if (!items.has(state.answers[key])) delete state.answers[key]
      })
    },
    llmAnswerDismissed: (state, { payload }: PayloadAction<{ discussionId: number | string; answerId: string }>) => {
      const key = discussionKey(payload.discussionId)
      if (state.answers[key] === payload.answerId) delete state.answers[key]
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionPhaseChanged, (state, { payload }) => payload === 'signingOut' ? initialState : state)
  },
})

export const { llmQueueChanged, llmStreamChanged, llmTaskCompleted, llmHistoryChanged, llmAnswerDismissed } = llm.actions
export const llmReducer = llm.reducer
export const selectLlmTasks = (state: RootState) => state.llm.tasks
export const selectLlmHistory = (state: RootState) => state.llm.history
export function selectLlmTask(state: RootState, discussionId: number | string) {
  const key = discussionKey(discussionId)
  const latest = state.llm.latestTasks[key]
  return latest
    ? state.llm.tasks.find(task => task.id === latest)
    : state.llm.tasks.find(task => discussionKey(task.discussionId) === key)
}
export const selectLlmStream = (state: RootState, id?: string) => id ? state.llm.streams[id] : undefined
export function selectLlmAnswer(state: RootState, discussionId: number | string) {
  const id = state.llm.answers[discussionKey(discussionId)]
  return id ? state.llm.history.find(item => item.id === id) : undefined
}
