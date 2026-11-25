import { isContextLengthError, trimPostsToContext } from './llmPostSelection'
import { addLlmHistoryEntry, type LlmHistoryItem } from './LlmHistory'
import { runSettingsOperation, settingsGeneration } from '../settings/persistence'
import { LlmProviderId, normalizeLlmProvider, sendOpenRouterChat } from './OpenRouter'
import { Storage } from './Storage'
import { t } from './Strings'
import { showNotificationBanner } from './Util'

export type LlmPendingTask = {
  id: string
  startedAt: number
  discussionId: number | string
  discussionTitle: string
  modelId: string
  modelName?: string
  dateFrom?: string
  dateTo?: string
  postCount: number
  prompt: string
  status: 'pending' | 'error'
  error?: string
  apiKey: string
  provider?: LlmProviderId
  baseUrl?: string
  systemPrompt?: string
  posts?: any[]
  ttlMs?: number
  stream?: { content: string; reasoning: string }
}

export type LlmQueueItem = Omit<LlmPendingTask, 'apiKey' | 'baseUrl' | 'posts' | 'systemPrompt' | 'stream'>
export type LlmTaskStream = NonNullable<LlmPendingTask['stream']>
type CompletionListener = (task: LlmPendingTask, answer: LlmHistoryItem, history: LlmHistoryItem[]) => void

class LlmQueueService {
  private tasks: LlmPendingTask[] = []
  private listeners = new Set<(tasks: LlmPendingTask[]) => void>()
  private completionListeners = new Set<CompletionListener>()
  private streamListeners = new Set<(id: string, stream: LlmTaskStream) => void>()
  private initialization?: Promise<void>
  private attempts = new Map<string, AbortController>()
  private epoch = 0

  init(): Promise<void> {
    if (this.initialization) return this.initialization
    const current = this.sessionGuard()
    this.initialization = runSettingsOperation(async () => {
      if (!current()) return
      const persisted = await Storage.getLlmPendingTasks()
      if (!current() || !Array.isArray(persisted) || !persisted.length) return
      this.tasks = persisted.map(({ stream: _stream, ...task }) => task.status === 'pending'
        ? { ...task, status: 'error', error: t('llm.errorInterrupted') || 'Dotaz byl přerušen ukončením aplikace.' }
        : task)
      await Storage.setLlmPendingTasks(this.tasks)
      if (current()) this.notify()
    }).catch(error => {
      if (current()) console.warn('Failed to init LlmQueue', error)
    })
    return this.initialization
  }

  reset() {
    this.epoch++
    this.attempts.forEach(controller => controller.abort())
    this.attempts.clear()
    this.initialization = undefined
    this.tasks = []
    this.notify()
  }

  private sessionGuard() {
    const epoch = this.epoch
    const generation = settingsGeneration()
    return () => this.epoch === epoch && settingsGeneration() === generation
  }

  getPendingTasks(): LlmPendingTask[] {
    return this.tasks
  }

  getPendingTaskForDiscussion(discussionId: number | string): LlmPendingTask | undefined {
    return this.tasks.find(
      t => `${t.discussionId}` === `${discussionId}` && t.status === 'pending',
    )
  }

  subscribe(listener: (tasks: LlmPendingTask[]) => void): () => void {
    this.listeners.add(listener)
    listener(this.tasks)
    return () => {
      this.listeners.delete(listener)
    }
  }

  onTaskCompleted(listener: CompletionListener): () => void {
    this.completionListeners.add(listener)
    return () => {
      this.completionListeners.delete(listener)
    }
  }

  onStream(listener: (id: string, stream: LlmTaskStream) => void) {
    this.streamListeners.add(listener)
    return () => { this.streamListeners.delete(listener) }
  }

  private notify() {
    this.listeners.forEach(fn => {
      try {
        fn([...this.tasks])
      } catch (e) {
        console.warn('LlmQueue listener error', e)
      }
    })
  }

  private async persist() {
    const current = this.sessionGuard()
    const stored = this.tasks.map(({ stream: _stream, ...task }) => task)
    try {
      await runSettingsOperation(async () => {
        if (current()) await Storage.setLlmPendingTasks(stored)
      })
    } catch (error) {
      if (current()) console.warn('Failed to persist LlmQueue', error)
    }
  }

  private generateId(): string {
    return 'llm-task-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7)
  }

  async enqueueTask(params: {
    apiKey: string
    modelId: string
    modelName?: string
    userPrompt: string
    discussionId: number | string
    discussionTitle: string
    posts: any[]
    dateFrom?: string
    dateTo?: string
    postCount: number
    systemPrompt?: string
    ttlMs?: number
    provider?: LlmProviderId
    baseUrl?: string
  }): Promise<string> {
    const current = this.sessionGuard()
    await this.init()
    if (!current()) return ''

    const task: LlmPendingTask = {
      id: this.generateId(),
      startedAt: Date.now(),
      discussionId: params.discussionId,
      discussionTitle: params.discussionTitle,
      modelId: params.modelId,
      modelName: params.modelName || params.modelId,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
      postCount: params.postCount,
      prompt: params.userPrompt.trim(),
      apiKey: params.apiKey,
      provider: params.provider ? normalizeLlmProvider(params.provider) : 'openrouter',
      baseUrl: params.baseUrl,
      systemPrompt: params.systemPrompt,
      posts: params.posts,
      ttlMs: params.ttlMs && params.ttlMs > 0 ? params.ttlMs : undefined,
      status: 'pending',
    }

    const discussionId = `${params.discussionId}`
    this.tasks = [task, ...this.tasks.filter(item => `${item.discussionId}` !== discussionId || item.status !== 'error')]
    this.notify()
    await this.persist()
    if (current() && this.tasks.includes(task)) void this.executeTask(task)

    return task.id
  }

  private async executeTask(task: LlmPendingTask) {
    const sessionCurrent = this.sessionGuard()
    const controller = new AbortController()
    this.attempts.set(task.id, controller)
    const current = () => sessionCurrent() && this.attempts.get(task.id) === controller
    let lastUpdate = -Infinity
    const publish = (stream: LlmTaskStream, force = false) => {
      const now = Date.now()
      if (!current() || (!force && now - lastUpdate < 80)) return
      lastUpdate = now
      this.streamListeners.forEach(listener => listener(task.id, stream))
    }
    try {
      const res = await sendOpenRouterChat({
        apiKey: task.apiKey,
        model: task.modelId,
        userPrompt: task.prompt,
        discussionId: task.discussionId,
        discussionTitle: task.discussionTitle,
        posts: task.posts || [],
        dateFrom: task.dateFrom,
        dateTo: task.dateTo,
        systemPrompt: task.systemPrompt,
        provider: task.provider,
        baseUrl: task.baseUrl,
        signal: controller.signal,
        onDelta: publish,
      })
      if (!current()) return
      publish({ content: res.content, reasoning: res.reasoning || '' }, true)

      const durationMs = Date.now() - task.startedAt

      await addLlmHistoryEntry({
        discussionId: task.discussionId,
        discussionTitle: task.discussionTitle,
        modelId: task.modelId,
        modelName: task.modelName,
        dateFrom: task.dateFrom,
        dateTo: task.dateTo,
        postCount: task.postCount,
        prompt: task.prompt,
        response: res.content,
        reasoning: res.reasoning || undefined,
        durationMs,
        usage: res.usage,
        expiresAt: task.ttlMs && task.ttlMs > 0 ? new Date(Date.now() + task.ttlMs).toISOString() : undefined,
      }, current, (answer, history) => {
        this.tasks = this.tasks.filter(item => item.id !== task.id)
        void this.persist()
        this.notifyCompletion(task, answer, history)
        this.notify()
      })
    } catch (err: any) {
      if (!current()) return
      const errorMsg = err?.message || t('llm.errorModelCommunication') || 'Chyba při komunikaci s modelem.'
      this.tasks = this.tasks.map(t =>
        t.id === task.id ? { ...t, status: 'error', error: errorMsg } : t,
      )
      this.notify()
      await this.persist()
    } finally {
      if (this.attempts.get(task.id) === controller) this.attempts.delete(task.id)
    }
  }

  private notifyCompletion(task: LlmPendingTask, answer: LlmHistoryItem, history: LlmHistoryItem[]) {
    if (this.completionListeners.size) {
      this.completionListeners.forEach(listener => {
        try {
          listener(task, answer, history)
        } catch (error) {
          console.warn('LlmQueue completion listener error', error)
        }
      })
      return
    }
    try {
      showNotificationBanner({
        title: t('llm.notificationAnsweredTitle') || 'LLM Asistent odpověděl',
        body: `${task.discussionTitle}: ${t('llm.notificationAnsweredBody') || 'odpověď je připravena v Knihovně'}`,
        tintColor: '#1E293B',
        icon: 'check-circle',
        onClick: () => {},
      })
    } catch {
      // Notification banner is optional.
    }
  }

  async retryTask(
    taskId: string,
    patch?: { posts?: any[]; dateFrom?: string; dateTo?: string; postCount?: number; trimToContext?: boolean },
  ): Promise<void> {
    const current = this.tasks.find(t => t.id === taskId)
    if (!current || current.status !== 'error') return

    let effectivePatch = patch
    if (patch?.trimToContext || (!patch && isContextLengthError(current.error))) {
      const trimmed = trimPostsToContext({
        posts: patch?.posts || current.posts || [],
        error: current.error,
        prompt: current.prompt,
        systemPrompt: current.systemPrompt,
        discussionTitle: current.discussionTitle,
        modelId: current.modelId,
      })
      effectivePatch = {
        posts: trimmed.posts,
        postCount: trimmed.posts.length,
        dateFrom: trimmed.dateFrom || current.dateFrom,
        dateTo: trimmed.dateTo || current.dateTo,
      }
    }

    const task: LlmPendingTask = {
      ...current,
      ...(effectivePatch || {}),
      status: 'pending',
      error: undefined,
      stream: undefined,
      startedAt: Date.now(),
    }
    this.tasks = this.tasks.map(item => (item.id === taskId ? task : item))
    const valid = this.sessionGuard()
    this.notify()
    await this.persist()
    if (valid() && this.tasks.includes(task)) void this.executeTask(task)
  }

  async retryTaskTrimmed(taskId: string): Promise<void> {
    return this.retryTask(taskId, { trimToContext: true })
  }

  async dismissTask(taskId: string): Promise<void> {
    const attempt = this.attempts.get(taskId)
    this.attempts.delete(taskId)
    attempt?.abort()
    this.tasks = this.tasks.filter(task => task.id !== taskId)
    this.notify()
    await this.persist()
  }
}

export const LlmQueue = new LlmQueueService()
