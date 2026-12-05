// Polling hook — periodic data refresh for live classroom updates.
// In Part 4 this polls the Java backend every ~2 seconds, matching the MVP spec.

import { useEffect, useRef, useState } from 'react'

export function usePolling(fetcher, intervalMs = 2000, enabled = true) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const idRef = useRef(0)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false

    const tick = async () => {
      const id = ++idRef.current
      try {
        const result = await fetcher()
        if (!cancelled && id === idRef.current) {
          setData(result)
          setError(null)
        }
      } catch (e) {
        if (!cancelled && id === idRef.current) setError(e)
      }
    }

    tick()
    const timer = setInterval(tick, intervalMs)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [fetcher, intervalMs, enabled])

  return { data, error }
}
