import { deleteLlmHistoryEntry, getLlmHistory } from '../src/lib/LlmHistory'
import { LlmQueue } from '../src/lib/LlmQueue'
import type { Nyx } from '../src/lib/Nyx'
import { sendOpenRouterChat, type OpenRouterChatParams } from '../src/lib/OpenRouter'
import { Storage } from '../src/lib/Storage'
import { clearAccountStorage, runSettingsOperation } from '../src/settings/persistence'
import { selectLlmAnswer, selectLlmHistory, selectLlmStream, selectLlmTask, selectLlmTasks } from '../src/store/llm'
import { bindLlmQueue, withLlmSession } from '../src/store/llmBinding'
import { sessionPhaseChanged, type SessionRuntime } from '../src/store/session'
import { createAppStore } from '../src/store/store'

jest.mock('@react-navigation/native', () => ({}))
jest.mock('../src/lib/Util', () => ({ showNotificationBanner: jest.fn() }))
jest.mock('../src/lib/OpenRouter', () => ({
  ...jest.requireActual('../src/lib/OpenRouter'),
  sendOpenRouterChat: jest.fn(),
}))

type Store = ReturnType<typeof createAppStore>
const params = {
  apiKey: 'sensitive-key',
  baseUrl: 'private-endpoint',
  modelId: 'test',
  userPrompt: 'Summarize the discussion',
  discussionId: 123,
  discussionTitle: 'Test',
  posts: [{ id: 1, content: 'private-post' }],
  systemPrompt: 'private-system-prompt',
  postCount: 1,
  ttlMs: 100_000,
}
const send = sendOpenRouterChat as jest.Mock
let runtime: SessionRuntime

beforeEach(async () => {
  await Storage.removeAll()
  send.mockReset()
})
afterEach(async () => {
  runtime?.stopLlm?.()
  jest.restoreAllMocks()
  await runSettingsOperation(async () => {})
})

function waitUntil(store: Store, ready: () => boolean) {
  return new Promise<void>(resolve => {
    if (ready()) return resolve()
    const stop = store.subscribe(() => {
      if (!ready()) return
      stop()
      resolve()
    })
  })
}

async function openLlm() {
  runtime = { client: {} as Nyx }
  const store = createAppStore(runtime)
  store.dispatch(sessionPhaseChanged('signedIn'))
  store.dispatch(bindLlmQueue())
  await LlmQueue.init()
  await runSettingsOperation(async () => {})
  return store
}

function modelRequest() {
  let input!: OpenRouterChatParams
  let resolve!: (answer: { content: string; model: string }) => void
  let reject!: (message: Error) => void
  send.mockImplementationOnce((next: OpenRouterChatParams) => {
    input = next
    return new Promise((done, fail) => { resolve = done; reject = fail })
  })
  return {
    delta: (content: string) => input.onDelta?.({ content, reasoning: 'thinking' }),
    complete: (content: string) => resolve({ content, model: 'test' }),
    fail: () => reject(new Error('offline')),
    signal: () => input.signal,
  }
}

it('publishes targeted stream updates and moves the exact completed answer into history', async () => {
  const store = await openLlm()
  const state = store.getState
  const first = modelRequest()
  const firstId = await LlmQueue.enqueueTask(params)
  const second = modelRequest()
  const secondId = await LlmQueue.enqueueTask(params)
  const reads = jest.spyOn(Storage, 'getLlmHistory')
  const queue = selectLlmTasks(state())

  first.delta('old stream')
  second.delta('new stream')
  expect(selectLlmTask(state(), 123)?.id).toBe(secondId)
  expect(selectLlmStream(state(), secondId)?.content).toBe('new stream')
  expect(selectLlmTasks(state())).toBe(queue)
  expect(reads).not.toHaveBeenCalled()
  expect(JSON.stringify(state())).not.toMatch(/sensitive-key|private-endpoint|private-post|private-system-prompt/)

  second.complete('new answer')
  await waitUntil(store, () => !!selectLlmAnswer(state(), 123))
  expect(selectLlmStream(state(), secondId)).toBeUndefined()
  expect(selectLlmAnswer(state(), 123)).toMatchObject({ response: 'new answer', expiresAt: expect.any(String) })
  first.complete('old answer')
  await waitUntil(store, () => selectLlmHistory(state()).length === 2)
  expect(selectLlmStream(state(), firstId)).toBeUndefined()
  expect(selectLlmAnswer(state(), 123)?.response).toBe('new answer')

  await deleteLlmHistoryEntry(selectLlmAnswer(state(), 123)!.id)
  expect(selectLlmAnswer(state(), 123)).toBeUndefined()
  expect(selectLlmHistory(state()).map(item => item.response)).toEqual(['old answer'])
})

it('shares retry state and drops late data from cancelled tasks and prior sessions', async () => {
  const store = await openLlm()
  const state = store.getState
  const initial = modelRequest()
  const id = await LlmQueue.enqueueTask(params)
  initial.fail()
  await waitUntil(store, () => selectLlmTask(state(), 123)?.status === 'error')
  const retry = modelRequest()
  await LlmQueue.retryTask(id)
  retry.delta('retried')
  expect(selectLlmStream(state(), id)?.content).toBe('retried')
  await LlmQueue.dismissTask(id)
  expect(retry.signal()?.aborted).toBe(true)
  retry.delta('late')
  retry.complete('cancelled')

  const logout = modelRequest()
  await LlmQueue.enqueueTask(params)
  runtime.client = undefined
  const clearing = clearAccountStorage()
  store.dispatch(sessionPhaseChanged('signingOut'))
  runtime.stopLlm?.()
  runtime.stopLlm = undefined
  expect(logout.signal()?.aborted).toBe(true)
  logout.delta('late after logout')
  logout.complete('logged out')
  const blocked = jest.fn()
  store.dispatch(withLlmSession(blocked))
  await clearing

  expect(blocked).not.toHaveBeenCalled()
  expect(selectLlmTasks(state())).toEqual([])
  expect(selectLlmStream(state(), id)).toBeUndefined()
  expect(await getLlmHistory()).toEqual([])
  expect(await Storage.getLlmPendingTasks()).toEqual([])
})
