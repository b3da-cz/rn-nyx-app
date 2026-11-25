import type { Nyx } from '../src/lib/Nyx'
import { selectNotepadEntry, selectNotepadList, selectNotepadSource } from '../src/store/notepad'
import { finishNotepadWebFallback, loadNotepadEntry, loadNotepadList } from '../src/store/notepadActions'
import { sessionPhaseChanged, type SessionRuntime } from '../src/store/session'
import { createAppStore } from '../src/store/store'

jest.mock('@react-navigation/native', () => ({}))

const html = (id: number, title: string) => `<a href="/notepad/${id}">${title}</a>`
const note = (id: number, title: string) => ({ id, title, content: title })

function openNotepad() {
  const api = { getNotepadPayload: jest.fn(), getNotepadPage: jest.fn(), getNotepadEntry: jest.fn() }
  const nyx = { api } as unknown as Nyx
  const runtime: SessionRuntime = { client: nyx }
  const store = createAppStore(runtime)
  const list = () => selectNotepadList(store.getState())
  const titles = () => list().sections.flatMap(section => section.entries.map(entry => entry.title))
  const entry = (id: number) => selectNotepadEntry(store.getState(), id)?.entry
  return { ...api, store, nyx, runtime, list, titles, entry }
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {}
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}

it('loads and refreshes the list after returning from the editor, reusing HTML when needed', async () => {
  const { store, nyx, getNotepadPayload, getNotepadPage, titles } = openNotepad()
  getNotepadPayload
    .mockResolvedValueOnce({ entries: [note(1, 'Original')] })
    .mockResolvedValueOnce({ _html: html(1, 'Renamed') })
    .mockResolvedValueOnce({ entries: [] })
  getNotepadPage.mockResolvedValue(html(2, 'Created'))
  const focusList = () => store.dispatch(loadNotepadList(nyx))

  await focusList()
  expect(titles()).toEqual(['Original'])
  expect(selectNotepadSource(store.getState(), 'B3DA')).toBe('api')
  await focusList()
  expect(titles()).toEqual(['Renamed'])
  expect(getNotepadPage).not.toHaveBeenCalled()
  await focusList()
  expect(titles()).toEqual(['Created'])
  expect(selectNotepadSource(store.getState(), ' b3da ')).toBe('html')
  expect(selectNotepadSource(store.getState(), 'someone')).toBeUndefined()
  expect(selectNotepadSource(store.getState())).toBeUndefined()
})

it('ignores an older network result if refresh completes first', async () => {
  const { store, nyx, getNotepadPayload, getNotepadPage, titles } = openNotepad()
  const older = deferred<{ entries: ReturnType<typeof note>[] }>()
  getNotepadPayload.mockReturnValueOnce(older.promise).mockResolvedValueOnce({ entries: [note(1, 'Fresh')] })
  const pending = store.dispatch(loadNotepadList(nyx))
  await store.dispatch(loadNotepadList(nyx))
  older.resolve({ entries: [note(2, 'Old')] })
  await pending
  expect(titles()).toEqual(['Fresh'])
  expect(getNotepadPage).not.toHaveBeenCalled()
})

it('accepts cookie results only from the current fallback and finishes an empty fallback', async () => {
  const { store, nyx, getNotepadPayload, getNotepadPage, list, titles } = openNotepad()
  getNotepadPayload.mockResolvedValue({ error: 'Unavailable' })
  getNotepadPage.mockRejectedValue(new Error('Offline'))
  const load = () => store.dispatch(loadNotepadList(nyx))
  await load()
  const oldId = list().load!.id
  await load()
  const id = list().load!.id
  const send = (requestId: string, raw?: string) => store.dispatch(finishNotepadWebFallback(nyx, requestId, raw))
  send(oldId, JSON.stringify({ entries: [note(2, 'Old')], done: true }))
  send(id, '{"entries":[],"done":false}')
  expect(list().load).toMatchObject({ id, phase: 'web' })

  send(id, JSON.stringify({ entries: [note(1, 'From cookies')], done: true }))
  expect(titles()).toEqual(['From cookies'])
  expect(selectNotepadSource(store.getState(), 'b3da')).toBe('cookies')
  expect(list().error).toBeUndefined()

  await load()
  send(list().load!.id, '{"entries":[],"done":true}')
  expect(list()).toEqual({ sections: [], source: 'cookies', error: 'Unavailable' })
  await load()
  expect(list().load?.phase).toBe('web')
  send(list().load!.id)
  expect(list().load).toBeUndefined()
})

it('keys details by note and keeps the refreshed detail on return from editing', async () => {
  const { store, nyx, getNotepadEntry, entry } = openNotepad()
  const older = deferred<{ selected_entry: ReturnType<typeof note> }>()
  getNotepadEntry
    .mockReturnValueOnce(older.promise)
    .mockResolvedValueOnce(note(2, 'Second'))
    .mockResolvedValueOnce({ selected_entry: note(1, 'Edited') })
    .mockResolvedValueOnce({ selected_entry: note(2, 'Wrong response') })

  const pending = store.dispatch(loadNotepadEntry(nyx, 1))
  await store.dispatch(loadNotepadEntry(nyx, 2))
  await store.dispatch(loadNotepadEntry(nyx, '1'))
  older.resolve({ selected_entry: note(1, 'Original') })
  await pending
  await store.dispatch(loadNotepadEntry(nyx, 1))
  expect(entry(1)?.content).toBe('Edited')
  expect(entry(2)?.content).toBe('Second')
  expect(selectNotepadEntry(store.getState(), 1)?.requestId).toBeUndefined()
})

it('clears private notes on logout and rejects callbacks from the previous session', async () => {
  const { store, nyx, runtime, getNotepadPayload, getNotepadPage, getNotepadEntry, list, entry } = openNotepad()
  getNotepadPayload.mockResolvedValue({})
  getNotepadPage.mockResolvedValue('')
  const response = deferred<ReturnType<typeof note>>()
  getNotepadEntry.mockResolvedValueOnce(note(1, 'Private')).mockReturnValueOnce(response.promise)
  await store.dispatch(loadNotepadList(nyx))
  const id = list().load!.id
  await store.dispatch(loadNotepadEntry(nyx, 1))
  const pending = store.dispatch(loadNotepadEntry(nyx, 2))

  runtime.client = undefined
  store.dispatch(sessionPhaseChanged('signingOut'))
  response.resolve(note(2, 'Late'))
  await pending
  store.dispatch(finishNotepadWebFallback(nyx, id, JSON.stringify({ entries: [note(3, 'Late')] })))

  expect(entry(1)).toBeUndefined()
  expect(entry(2)).toBeUndefined()
  expect(list()).toEqual({ sections: [] })
})
