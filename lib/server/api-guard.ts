/**
 * Protection des routes API consommées par le front (/api/verify, /api/verify-niu).
 *
 * Un appel est accepté seulement s'il porte :
 *  - le cookie de session `va_session`, signé HMAC et non expiré (émis par
 *    /api/session après validation Cloudflare Turnstile) ;
 *  - une origine same-origin (Sec-Fetch-Site / Origin) ;
 *  - l'en-tête `X-VA-Client: web`.
 *
 * Ce n'est pas infranchissable (tout ce que fait un navigateur peut être
 * rejoué), mais un script doit résoudre un challenge Turnstile par session.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"

export const SESSION_COOKIE = "va_session"
export const SESSION_EXP_COOKIE = "va_session_exp"
export const SESSION_TTL_SECONDS = 2 * 60 * 60
export const CLIENT_HEADER = "x-va-client"
export const CLIENT_HEADER_VALUE = "web"

const isProd = process.env.NODE_ENV === "production"

const ALLOWED_ORIGINS = new Set([
  "https://vattestation.cm",
  "https://www.vattestation.cm",
  "https://vattestation.asac-cameroun.org",
  ...(isProd ? [] : ["http://localhost:3000", "http://127.0.0.1:3000", "http://192.168.1.168:3000"]),
])

// En dev sans secret configuré : secret aléatoire par process (sessions perdues au redémarrage).
const devFallbackSecret = randomBytes(32).toString("hex")

function sessionSecret(): string | null {
  const secret = process.env.API_SESSION_SECRET
  if (secret && secret.length >= 32) return secret
  return isProd ? null : devFallbackSecret
}

function hmac(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url")
}

/** Valeur du cookie : `exp.nonce.signature` (exp en secondes epoch). */
export function signSession(): string | null {
  const secret = sessionSecret()
  if (!secret) return null
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS
  const payload = `${exp}.${randomBytes(12).toString("base64url")}`
  return `${payload}.${hmac(payload, secret)}`
}

export function verifySession(value: string | undefined): boolean {
  const secret = sessionSecret()
  if (!secret || !value) return false
  const parts = value.split(".")
  if (parts.length !== 3) return false
  const [exp, nonce, signature] = parts
  const expected = Buffer.from(hmac(`${exp}.${nonce}`, secret))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false
  const expSeconds = Number(exp)
  return Number.isFinite(expSeconds) && expSeconds > Date.now() / 1000
}

export function isSameOrigin(headers: Headers): boolean {
  const fetchSite = headers.get("sec-fetch-site")
  if (fetchSite) return fetchSite === "same-origin"
  // Navigateurs anciens sans Sec-Fetch-* : on se rabat sur Origin.
  const origin = headers.get("origin")
  return !!origin && ALLOWED_ORIGINS.has(origin)
}

function readCookie(headers: Headers, name: string): string | undefined {
  const raw = headers.get("cookie")
  if (!raw) return undefined
  for (const part of raw.split(";")) {
    const [key, ...rest] = part.trim().split("=")
    if (key === name) return rest.join("=")
  }
  return undefined
}

function deny(status: 401 | 403 | 503, code: string): Response {
  return Response.json(
    { status: false, success: false, code, message: "Accès refusé." },
    { status, headers: { "Cache-Control": "no-store" } },
  )
}

/** Renvoie une réponse d'erreur si la requête ne vient pas du front, sinon null. */
export function guardApiRequest(request: Request): Response | null {
  if (!sessionSecret()) {
    console.error("[api-guard] API_SESSION_SECRET absent ou trop court (>= 32 caractères requis)")
    return deny(503, "NON_CONFIGURE")
  }
  const { headers } = request
  if (!isSameOrigin(headers) || headers.get(CLIENT_HEADER) !== CLIENT_HEADER_VALUE) {
    return deny(403, "ORIGINE_REFUSEE")
  }
  if (!verifySession(readCookie(headers, SESSION_COOKIE))) {
    return deny(401, "SESSION_REQUISE")
  }
  return null
}
