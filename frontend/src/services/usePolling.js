// Polling hook — periodic data refresh for live classroom updates (~2s).
// - Chained setTimeout: no overlapping requests (next tick starts only after
//   the previous fetch settles).
// - Pauses when the tab is hidden and resumes on return.
// - data starts as undefined ("never loaded") and becomes null when the
//   fetcher legitimately returns null ("loaded, nothing there"), so screens
//   can distinguish spinner-vs-empty states.

import { useEffect, useRef, useState } from 'react'

export function usePolling(fetcher, intervalMs = 2000, enabled = true) {
  const [data, setData] = useState(undefined) // undefined = not loaded yet
  const [error, setError] = useState(null)
  const generationRef = useRef(0)
  const fetcherRef = useRef(fetcher)

  // Keep the latest fetcher without restarting the poll loop on re-renders.
  useEffect(() => {
    fetcherRef.current = fetcher
  }, [fetcher])

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    const generation = ++generationRef.current
    let timer = null
    let inFlight = false

    const tick = async () => {
      if (cancelled) return
      // Skip this cycle while the tab is hidden (e.g. student switched apps);
      // the loop reschedules itself and a visibilitychange listener refetches
      // immediately when the tab becomes active again.
      if (typeof document !== 'undefined' && document.hidden) {
        timer = setTimeout(tick, intervalMs)
        return
      }
      if (inFlight) return // a concurrent tick is already running
      inFlight = true
      try {
        const result = await fetcherRef.current()
        if (cancelled || generation !== generationRef.current) return
        setData(result)
        setError(null)
      } catch (e) {
        if (cancelled || generation !== generationRef.current) return
        setError(e)
      } finally {
        inFlight = false
        if (!cancelled && generation === generationRef.current) {
          timer = setTimeout(tick, intervalMs)
        }
      }
    }

    // Resume polling immediately (not on the next tick) when the tab
    // returns to the foreground. If a fetch is already in flight, let its
    // own finally-block reschedule instead of starting a duplicate chain.
    const onVisible = () => {
      if (cancelled || document.hidden || inFlight) return
      if (timer) clearTimeout(timer)
      tick()
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisible)
    }

    tick()
    return () => {
      cancelled = true
      generationRef.current++
      if (timer) clearTimeout(timer)
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisible)
      }
    }
  }, [fetcherRef, intervalMs, enabled])

  return { data, error }
}
