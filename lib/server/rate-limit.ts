/**
 * Limitation de débit par IP, en mémoire (fenêtres glissantes).
 *
 * Valable par instance Node : avec plusieurs instances derrière un load
 * balancer, remplacer par un store partagé (Redis).
 */
interface Window {
  limit: number
  windowMs: number
}

export interface RateLimiter {
  check(key: string): { allowed: boolean; retryAfter: number }
}

export function createRateLimiter(windows: Window[]): RateLimiter {
  const hits = new Map<string, number[]>()
  const maxWindow = Math.max(...windows.map((w) => w.windowMs))
  let lastSweep = Date.now()

  const sweep = (now: number) => {
    if (now - lastSweep < 60_000) return
    lastSweep = now
    for (const [key, stamps] of hits) {
      const kept = stamps.filter((t) => now - t < maxWindow)
      if (kept.length === 0) hits.delete(key)
      else hits.set(key, kept)
    }
  }

  return {
    check(key) {
      const now = Date.now()
      sweep(now)
      const stamps = (hits.get(key) ?? []).filter((t) => now - t < maxWindow)

      for (const { limit, windowMs } of windows) {
        const inWindow = stamps.filter((t) => now - t < windowMs)
        if (inWindow.length >= limit) {
          hits.set(key, stamps)
          const retryAfter = Math.ceil((inWindow[0] + windowMs - now) / 1000)
          return { allowed: false, retryAfter: Math.max(retryAfter, 1) }
        }
      }

      stamps.push(now)
      hits.set(key, stamps)
      return { allowed: true, retryAfter: 0 }
    },
  }
}

/** IP client : premier élément de X-Forwarded-For, sinon X-Real-IP. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim()
    if (first) return first
  }
  return headers.get("x-real-ip")?.trim() || "unknown"
}
