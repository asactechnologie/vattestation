/**
 * Appels aux routes API protégées (/api/verify, /api/verify-niu).
 *
 * Ajoute l'en-tête client attendu par lib/server/api-guard.ts et, si le serveur
 * répond 401 SESSION_REQUISE, obtient une session (challenge Turnstile puis
 * POST /api/session) avant de rejouer la requête une seule fois.
 */
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"

export class SecurityCheckError extends Error {
  constructor(message = "Vérification de sécurité échouée") {
    super(message)
    this.name = "SecurityCheckError"
  }
}

interface TurnstileApi {
  render(container: HTMLElement, options: Record<string, unknown>): string
  execute(widgetId: string): void
  reset(widgetId: string): void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

let scriptPromise: Promise<TurnstileApi> | null = null

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (scriptPromise) return scriptPromise
  scriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script")
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new SecurityCheckError()))
    script.onerror = () => {
      scriptPromise = null
      script.remove()
      reject(new SecurityCheckError("Impossible de charger Turnstile"))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

/**
 * Exécute un challenge Turnstile. Invisible pour la plupart des visiteurs ;
 * si Cloudflare exige une interaction, le widget s'affiche en bas de l'écran.
 */
async function getTurnstileToken(): Promise<string> {
  if (!SITE_KEY) return "" // dev sans clé : le serveur accepte si TURNSTILE_SECRET_KEY est absent
  const turnstile = await loadTurnstile()

  return new Promise<string>((resolve, reject) => {
    const container = document.createElement("div")
    container.style.cssText =
      "position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:9999"
    document.body.appendChild(container)

    const cleanup = () => container.remove()
    turnstile.render(container, {
      sitekey: SITE_KEY,
      appearance: "interaction-only",
      callback: (token: string) => {
        cleanup()
        resolve(token)
      },
      "error-callback": () => {
        cleanup()
        reject(new SecurityCheckError())
      },
      "timeout-callback": () => {
        cleanup()
        reject(new SecurityCheckError())
      },
    })
  })
}

let sessionPromise: Promise<void> | null = null

/** Une seule obtention de session à la fois, partagée entre appels concurrents. */
function ensureSession(): Promise<void> {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const token = await getTurnstileToken()
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ token }),
      })
      if (!res.ok) throw new SecurityCheckError()
    })().finally(() => {
      sessionPromise = null
    })
  }
  return sessionPromise
}

async function isSessionRequired(res: Response): Promise<boolean> {
  if (res.status !== 401) return false
  try {
    const body = (await res.clone().json()) as { code?: string }
    return body?.code === "SESSION_REQUISE"
  } catch {
    return false
  }
}

export async function guardedFetch(url: string, body: unknown): Promise<Response> {
  const send = () =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-VA-Client": "web" },
      credentials: "same-origin",
      body: JSON.stringify(body),
    })

  const res = await send()
  if (!(await isSessionRequired(res))) return res

  await ensureSession()
  return send()
}
