import DeviceInfo from 'react-native-device-info'
import { RNNotificationBanner } from 'react-native-notification-banner'
import { confirm } from '../component/ConfirmationDialog'
import { t } from './Strings'
import { showNotificationBanner } from './Util'
import { NyxEventsApi } from './NyxEventsApi'
// @ts-ignore
import { gplayTestId } from '../../keys.json'

export const isGplayTestUsername = (username?: string) => {
  const expected = typeof gplayTestId === 'string' ? gplayTestId.trim().toLowerCase() : ''
  return !!expected && !!username && username.trim().toLowerCase() === expected
}

export class Nyx {
  api: NyxEventsApi
  appVersion: string
  userAgent: string
  username?: string
  lastError = ''
  holdErrorDepth = 0
  heldError = ''
  heldServedFromCache = false
  private readonly errorObserver: ReturnType<NyxEventsApi['onError']['subscribe']>
  private isDisposed = false
  constructor(username?) {
    this.username = username
    this.appVersion = DeviceInfo.getVersion()
    this.userAgent = `Nnn v${
      this.appVersion
    } | ${DeviceInfo.getSystemName()} ${DeviceInfo.getSystemVersion()} | ${DeviceInfo.getModel()}`
    this.api = new NyxEventsApi({ appName: this.userAgent })
    this.errorObserver = this.api.onError.subscribe().then(msg => {
      if (!msg.includes('Hlas bude pro uživatele viditelný.')) {
        this.showNotification(msg)
      }
    })
  }

  dispose() {
    this.isDisposed = true
    this.errorObserver.unsubscribe()
  }

  logout() {
    if (this.isDisposed) return
    this.api.onLogout.emit()
    if (this.api.getAuth().token) void this.api.deleteAuthToken()
  }

  async ratePost(post, vote) {
    const res = await this.api.ratePost(post, vote)
    if (res?.error && res.code === 'NeedsConfirmation') {
      const isConfirmed = await confirm(t('confirm'), res?.message || 'Potvrď viditelný negativní hlas')
      if (isConfirmed) {
        return this.ratePost(post, 'negative_visible')
      }
    }
    return res
  }

  holdErrors() {
    this.holdErrorDepth += 1
  }

  // One failed request can emit the same error twice. Hold those, then show a single
  // banner. When the screen fell back to cache, that banner also says so.
  releaseErrors(servedFromCache = false) {
    if (servedFromCache) {
      this.heldServedFromCache = true
    }
    if (this.holdErrorDepth === 0) {
      return
    }
    this.holdErrorDepth -= 1
    if (this.holdErrorDepth > 0) {
      return
    }
    const msg = this.heldError
    const served = this.heldServedFromCache
    this.heldError = ''
    this.heldServedFromCache = false
    if (!msg) {
      return
    }
    const servedLine = t('profile.discussionCacheServed')
    this.showErrorBanner(served ? `${msg}\n${servedLine}` : msg, msg)
  }

  showNotification(msg) {
    if (this.isDisposed) return
    this.lastError = msg || ''
    if (this.holdErrorDepth > 0) {
      this.heldError = msg || this.heldError
      return
    }
    this.showErrorBanner(msg, msg)
  }

  showErrorBanner(body: string, raw = '') {
    if (this.isDisposed) return
    showNotificationBanner({
      title: 'Error',
      body,
      tintColor: '#FF0000',
      textColor: '#FFFFFF',
      icon: 'alert-circle',
      onClick: async () => {
        if (raw === 'Invalid token') {
          this.logout()
        }
        RNNotificationBanner.Dismiss()
      },
    })
  }
}
