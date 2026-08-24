// Import React hooks used to run code on an interval
import { useEffect, useRef } from 'react'

// Default polling time is 12 seconds
export const DEFAULT_POLLING_INTERVAL = 12000

// Reusable hook for refreshing page data without refreshing the browser
function usePolling(callback, options = {}) {
  // Read options with simple defaults
  const { enabled = true, interval = DEFAULT_POLLING_INTERVAL } = options

  // Store the latest callback so the interval always calls fresh page logic
  const callbackRef = useRef(callback)

  // Keep callbackRef updated whenever the page gives us a new function
  useEffect(() => {
    callbackRef.current = callback
  }, [callback])

  // Start and clean up the interval
  useEffect(() => {
    // Do not start polling when the page is not ready
    if (!enabled) {
      return undefined
    }

    // Function runs every interval without reloading the page
    const runPollingCallback = () => {
      // Skip polling when the browser tab is hidden
      if (document.visibilityState !== 'visible') {
        return
      }

      // Run the latest load function and avoid unhandled errors
      Promise.resolve(callbackRef.current?.()).catch(() => {})
    }

    // Start polling
    const intervalId = window.setInterval(runPollingCallback, interval)

    // Stop polling when the page unmounts
    return () => window.clearInterval(intervalId)
  }, [enabled, interval])
}

// Export hook so pages can reuse it
export default usePolling
