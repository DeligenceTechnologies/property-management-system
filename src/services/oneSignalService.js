// Run an action when the OneSignal Web SDK has finished initializing.
function withOneSignal(action, browser = globalThis.window) {
  if (browser?.OneSignalSDK) {
    Promise.resolve(action(browser.OneSignalSDK)).catch(() => {})
    return
  }

  if (!Array.isArray(browser?.OneSignalDeferred)) return

  browser.OneSignalDeferred.push((OneSignal) => {
    Promise.resolve(action(OneSignal)).catch(() => {})
  })
}

// External ID joins all of one signed-in user's device subscriptions together.
export function identifyOneSignalUser(userId, browser = globalThis.window) {
  if (!userId) return
  withOneSignal(async (OneSignal) => {
    await OneSignal.login(userId)
    if (OneSignal.Notifications.permission) {
      await OneSignal.User.PushSubscription.optIn()
    }
  }, browser)
}

// Remove account identity on logout, especially important on shared computers.
export function disconnectOneSignalUser(browser = globalThis.window) {
  withOneSignal(async (OneSignal) => {
    await OneSignal.User.PushSubscription.optOut()
    await OneSignal.logout()
  }, browser)
}
