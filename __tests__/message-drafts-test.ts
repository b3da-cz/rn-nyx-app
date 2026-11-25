import { clubDraftKey, mailDraftKey, normalizeMessageDrafts } from '../src/lib/messageDrafts'
import { Storage } from '../src/lib/Storage'
import { clearAccountStorage, settingsGeneration } from '../src/settings/persistence'
import {
  cancelDraftFlush, clearSentDraft, flushMessageDrafts, hydrateMessageDrafts, openMailDraft, rememberDraft,
} from '../src/store/messageDraftActions'
import { selectMessageDraft } from '../src/store/messageDrafts'
import { sessionPhaseChanged, type SessionRuntime } from '../src/store/session'
import { createAppStore } from '../src/store/store'

jest.mock('@react-navigation/native', () => ({}))

beforeEach(async () => { await clearAccountStorage() })

it('separates club keys from canonical mail usernames and drops blank drafts', () => {
  expect(clubDraftKey(12)).toBe('12')
  expect(clubDraftKey(0)).toBe('')
  expect(mailDraftKey(' pepa ')).toBe('PEPA')
  expect(normalizeMessageDrafts({ club: { '4': '  ' }, mail: { PEPA: 'a' }, extra: 1 })).toEqual({
    club: {}, mail: { PEPA: 'a' },
  })
})

it('merges edits and deletions made before hydration with the existing drafts on disk', async () => {
  await Storage.setMessageDrafts({ club: { '15': 'old', '16': 'keep' }, mail: { PEPA: 'Pepa', KAREL: 'Karel' } })
  const generation = settingsGeneration()
  const store = createAppStore()
  store.dispatch(rememberDraft(generation, 'club', '15', 'updated'))
  store.dispatch(rememberDraft(generation, 'mail', 'PEPA', ' '))
  await store.dispatch(flushMessageDrafts(generation))

  const restarted = createAppStore()
  await restarted.dispatch(hydrateMessageDrafts(generation))
  expect(restarted.getState().messageDrafts.drafts).toEqual({
    club: { '15': 'updated', '16': 'keep' }, mail: { KAREL: 'Karel' },
  })
})

it('switches recipients quickly without carrying a previous recipient’s draft over', async () => {
  await Storage.setMessageDrafts({ club: {}, mail: { PEPA: 'Pepa', KAREL: 'Karel' } })
  const generation = settingsGeneration()
  const { dispatch } = createAppStore()
  await dispatch(hydrateMessageDrafts(generation))
  expect(dispatch(openMailDraft(generation, '', 'pepa', ''))).toBe('Pepa')
  dispatch(rememberDraft(generation, 'mail', 'PEPA', 'new Pepa'))
  expect(dispatch(openMailDraft(generation, 'PEPA', 'karel', 'new Pepa'))).toBe('Karel')
  expect(dispatch(openMailDraft(generation, 'KAREL', 'PEPA', 'Karel'))).toBe('new Pepa')
  expect(dispatch(openMailDraft(generation, '', 'ada', 'typed before picking'))).toBe('typed before picking')
  await dispatch(flushMessageDrafts(generation))
})

it('clears only the text that was sent, preserving newer edits and other conversations', async () => {
  const generation = settingsGeneration()
  const store = createAppStore()
  store.dispatch(rememberDraft(generation, 'mail', 'PEPA', 'new text'))
  store.dispatch(rememberDraft(generation, 'mail', 'KAREL', 'for Karel'))
  store.dispatch(clearSentDraft(generation, 'mail', 'PEPA', 'older text'))
  expect(selectMessageDraft(store.getState(), 'mail', 'PEPA')).toBe('new text')
  store.dispatch(clearSentDraft(generation, 'mail', 'PEPA', 'new text'))
  await store.dispatch(flushMessageDrafts(generation))
  expect(await Storage.getMessageDrafts()).toEqual({ club: {}, mail: { KAREL: 'for Karel' } })
})

it('rejects stale editor writes after logout and clears the persisted drafts', async () => {
  const runtime: SessionRuntime = {}
  const store = createAppStore(runtime)
  const generation = settingsGeneration()
  store.dispatch(rememberDraft(generation, 'club', '15', 'old account'))
  await store.dispatch(flushMessageDrafts(generation))
  const clearing = clearAccountStorage()
  store.dispatch(sessionPhaseChanged('signingOut'))
  cancelDraftFlush(runtime)
  await clearing
  store.dispatch(sessionPhaseChanged('signedIn'))
  store.dispatch(rememberDraft(generation, 'club', '15', 'stale editor'))
  await store.dispatch(flushMessageDrafts(generation))
  expect(selectMessageDraft(store.getState(), 'club', '15')).toBe('')
  expect(await Storage.getMessageDrafts()).toBeNull()
})
