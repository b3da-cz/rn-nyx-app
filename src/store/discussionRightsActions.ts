import { nanoid } from '@reduxjs/toolkit'
import {
  applyRightsResponse, clampDiscussionDays, DISCUSSION_DAYS_MIN, parseDiscussionRightsPage, rightKeysFor,
  type DiscussionRightKey, type DiscussionRightsRow,
} from '../lib/discussionRights'
import { discussionRightsFinished, discussionRightsRowKey, discussionRightsStarted, selectDiscussionRights } from './discussionRights'
import type { SessionRuntime } from './session'
import type { AppDispatch, RootState } from './store'

type RightsEdit =
  | { type: 'toggle'; row: string; right: DiscussionRightKey }
  | { type: 'days'; row: string; days: number }
  | { type: 'remove'; row: string }
  | { type: 'add'; username: string }

export const loadDiscussionRights = (key: string) =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    const client = runtime.client
    const entry = selectDiscussionRights(getState(), key)
    if (!client || !entry.viewers || entry.operation) return
    const request = { key, id: nanoid() }
    dispatch(discussionRightsStarted({ ...request, kind: 'load' }))
    try {
      const page = parseDiscussionRightsPage(await client.api.getDiscussionRightsPage(key))
      dispatch(discussionRightsFinished({ ...request, page, loadError: !page.rows.length }))
    } catch {
      dispatch(discussionRightsFinished({ ...request, loadError: true }))
    }
  }

export const editDiscussionRights = (key: string, edit: RightsEdit) =>
  async (dispatch: AppDispatch, getState: () => RootState, runtime: SessionRuntime) => {
    const client = runtime.client
    const entry = selectDiscussionRights(getState(), key)
    if (!client || !entry.viewers || entry.operation || !entry.page.canEdit) return false
    const request = { key, id: nanoid() }
    const previous = 'row' in edit ? entry.page.rows.find(row => discussionRightsRowKey(row) === edit.row) : undefined
    if ('row' in edit && (!previous || previous.kind === 'owner')) return false

    if (edit.type === 'toggle' && previous && rightKeysFor(previous).includes(edit.right)) {
      const right = edit.right
      const value = !previous.rights[right]
      const row = { ...previous, rights: { ...previous.rights, [right]: value } }
      return updateRow(right, previous, row, () => client.api.setDiscussionRight(key, right, value, previous.username || undefined))
    }
    if (edit.type === 'days' && previous?.username) {
      const days = clampDiscussionDays(edit.days)
      if (days === (previous.daysLeft ?? DISCUSSION_DAYS_MIN)) return false
      return updateRow('days', previous, { ...previous, daysLeft: days }, () =>
        client.api.setDiscussionDaysLeft(key, previous.username, days))
    }

    if (edit.type !== 'add' && (edit.type !== 'remove' || previous?.kind !== 'user' || !previous.username)) return false
    dispatch(discussionRightsStarted({ ...request, kind: edit.type }))
    const isCurrent = () => runtime.client === client &&
      selectDiscussionRights(getState(), key).operation?.id === request.id
    try {
      const result = edit.type === 'add'
        ? await client.api.addDiscussionRights(key, edit.username)
        : await client.api.deleteDiscussionRights(key, previous!.username)
      if (!isCurrent() || !result || result.error) return false
      const loaded = await client.api.getDiscussionRightsPage(key).then(parseDiscussionRightsPage).catch(() => undefined)
      const page = loaded?.rows.length ? loaded : undefined
      if (!isCurrent()) return false
      dispatch(discussionRightsFinished({
        ...request, page, removed: edit.type === 'remove' ? edit.row : undefined, loadError: !page?.rows.length,
      }))
      return true
    } catch {
      return false
    } finally {
      dispatch(discussionRightsFinished(request))
    }

    async function updateRow(
      kind: string, before: DiscussionRightsRow, optimistic: DiscussionRightsRow, update: () => Promise<any>,
    ) {
      dispatch(discussionRightsStarted({ ...request, kind, row: optimistic }))
      let row = before
      try {
        const result = await update()
        if (result && !result.error) row = applyRightsResponse(optimistic, result)
        return row !== before
      } catch {
        return false
      } finally {
        dispatch(discussionRightsFinished({ ...request, row }))
      }
    }
  }
