/**
 * Validation côté serveur d'un token Cloudflare Turnstile.
 * https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
 */
const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"

const ALLOWED_HOSTNAMES = new Set([
  "vattestation.cm",
  "www.vattestation.cm",
  "vattestation.asac-cameroun.org",
])

interface SiteverifyResponse {
  success: boolean
  hostname?: string
  "error-codes"?: string[]
}

export type TurnstileResult = { ok: true } | { ok: false; reason: string }

export async function verifyTurnstile(token: string, ip: string): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) {
    if (process.env.NODE_ENV !== "production") return { ok: true } // dev sans clé
    return { ok: false, reason: "NOT_CONFIGURED" }
  }
  if (!token || token.length > 2048) return { ok: false, reason: "MISSING_TOKEN" }

  const form = new URLSearchParams({ secret, response: token })
  if (ip && ip !== "unknown") form.set("remoteip", ip)

  try {
    const res = await fetch(SITEVERIFY_URL, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    })
    const data = (await res.json()) as SiteverifyResponse
    if (!data.success) return { ok: false, reason: (data["error-codes"] ?? []).join(",") || "REJECTED" }
    // Les clés de test Cloudflare renvoient hostname "example.com" : on ne contrôle qu'en production.
    if (process.env.NODE_ENV === "production" && data.hostname && !ALLOWED_HOSTNAMES.has(data.hostname)) {
      return { ok: false, reason: `HOSTNAME:${data.hostname}` }
    }
    return { ok: true }
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : "NETWORK" }
  }
}
