import type { Auth } from 'nyx-api'
import { Bugfender } from '@bugfender/rn-bugfender'
import { isGplayTestUsername, type Nyx } from '../lib/Nyx'
import { Storage } from '../lib/Storage'
import { runSettingsOperation } from '../settings/persistence'

export type StoredAuth = Auth & { isConfirmed?: boolean }

function hasToken(auth: StoredAuth) {
  return typeof auth.token === 'string' && auth.token.length > 9 && auth.token !== 'undefined'
}

export function restoreAuth(client: Nyx, auth: StoredAuth) {
  if (!auth.username?.trim() || !hasToken(auth)) return 'signedOut'
  if (!auth.isConfirmed && !auth.confirmationCode && !isGplayTestUsername(auth.username)) return 'signedOut'
  setClientAuth(client, auth)
  // Older builds stored confirmed tester sessions separately from the regular pairing flow.
  return auth.isConfirmed || isGplayTestUsername(auth.username) ? 'signedIn' : 'confirmation'
}

export async function requestAuth(client: Nyx, username: string, testToken?: string): Promise<StoredAuth | undefined> {
  if (!isGplayTestUsername(username)) {
    const auth = await client.api.createAuthToken(username)
    return { ...auth, isConfirmed: false }
  }
  if (!testToken?.trim()) return
  const auth = { username, token: testToken.trim(), isConfirmed: true }
  client.api.setAuth(auth)
  if (await verifyAuth(client)) return auth
}

export async function verifyAuth(client: Nyx) {
  const response = await client.api.getContext()
  return !('error' in response)
}

export async function persistAuth(client: Nyx, auth: StoredAuth, isCurrent: () => boolean) {
  const saved = await runSettingsOperation(async () => {
    if (!isCurrent()) return false
    await Storage.setAuth(auth)
    return isCurrent()
  })
  if (saved) setClientAuth(client, auth)
  return saved
}

function setClientAuth(client: Nyx, auth: StoredAuth) {
  client.username = auth.username
  client.api.setAuth(auth)
  Bugfender.setDeviceKey('@username', auth.username || '')
  Bugfender.log('INFO', 'App: Nyx initialized')
}
