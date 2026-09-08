// Permission belongs to this website in this browser, not to a tenant account.
let requestedThisPage = false

export function requestBrowserNotificationPermission(browser = globalThis.window) {
  if (
    !browser?.isSecureContext ||
    !browser.Notification ||
    typeof browser.Notification.requestPermission !== 'function' ||
    browser.Notification.permission === 'denied' ||
    requestedThisPage
  ) {
    return
  }

  requestedThisPage = true

  try {
    const enableOneSignal = (OneSignal) => {
      if (browser.Notification.permission === 'granted') {
        return OneSignal.User.PushSubscription.optIn()
      }
      return OneSignal.Notifications.requestPermission(false)
    }

    // Use the ready SDK when the page has finished OneSignal initialization.
    if (browser.OneSignalSDK?.Notifications) {
      Promise.resolve(enableOneSignal(browser.OneSignalSDK)).catch(() => {})
      return
    }

    // OneSignal creates the push subscription after the native prompt is allowed.
    if (Array.isArray(browser.OneSignalDeferred)) {
      browser.OneSignalDeferred.push((OneSignal) => {
        Promise.resolve(enableOneSignal(OneSignal)).catch(() => {})
      })
      return
    }

    // Native fallback keeps prompting available if the remote SDK did not load.
    Promise.resolve(browser.Notification.requestPermission()).catch(() => {})
  } catch {
    // Unsupported or browser-blocked prompting must never interrupt sign-in.
  }
}
