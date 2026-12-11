/**
 * Appels aux routes API protégées (/api/verify, /api/verify-niu).
 *
 * - Ajoute l'en-tête client attendu par lib/server/api-guard.ts.
 * - Obtient une session (challenge Turnstile puis POST /api/session) AVANT
 *   l'appel si aucune session valide n'est connue, et la pré-chauffe au
 *   chargement de la page (prewarmSession) pour que le challenge soit résolu
 *   pendant que l'utilisateur saisit sa recherche.
 * - Sur 401 SESSION_REQUISE (cookie expiré/invalide), renouvelle la session et
 *   rejoue la requête une seule fois.
 */
import i18n from "@/lib/i18n"

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
/** Cookie lisible par le client (posé par /api/session) : expiration de la session, en secondes epoch. */
const SESSION_EXP_COOKIE = "va_session_exp"
/** Au-delà, on abandonne le challenge plutôt que de laisser la vérification tourner indéfiniment. */
const CHALLENGE_TIMEOUT_MS = 30_000
/** Si le challenge exige une interaction, on laisse plus de temps à l'utilisateur. */
const INTERACTIVE_TIMEOUT_MS = 120_000

export class SecurityCheckError extends Error {
  constructor(message = "Vérification de sécurité échouée") {
    super(message)
    this.name = "SecurityCheckError"
  }
}

interface TurnstileApi {
  render(container: HTMLElement, options: Record<string, unknown>): string
  remove(widgetId: string): void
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

/** Fenêtre affichée uniquement si Cloudflare exige une interaction (case à cocher). */
function createChallengeOverlay() {
  const overlay = document.createElement("div")
  overlay.setAttribute("role", "dialog")
  overlay.setAttribute("aria-modal", "true")
  overlay.style.cssText =
    "position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(15,23,42,.55);backdrop-filter:blur(4px)"

  const card = document.createElement("div")
  card.style.cssText =
    "display:flex;flex-direction:column;align-items:center;gap:12px;max-width:340px;padding:20px;border-radius:16px;background:var(--background,#fff);color:var(--foreground,#0f172a);box-shadow:0 20px 40px rgba(0,0,0,.25);text-align:center;font-size:14px;font-weight:600"

  const label = document.createElement("p")
  label.textContent = i18n.t("result.securityCheckPrompt")
  label.style.margin = "0"

  const widget = document.createElement("div")
  card.append(label, widget)
  overlay.append(card)
  document.body.appendChild(overlay)

  return {
    widget,
    show: () => (overlay.style.display = "flex"),
    remove: () => overlay.remove(),
  }
}

/**
 * Exécute un challenge Turnstile. Invisible pour la plupart des visiteurs ;
 * si Cloudflare exige une interaction, une fenêtre explicite s'affiche.
 */
async function getTurnstileToken(): Promise<string> {
  if (!SITE_KEY) return "" // dev sans clé : le serveur accepte si TURNSTILE_SECRET_KEY est absent
  const turnstile = await loadTurnstile()

  return new Promise<string>((resolve, reject) => {
    const overlay = createChallengeOverlay()
    const widget: { id?: string } = {}
    let settled = false
    let timer = setTimeout(() => finish(new SecurityCheckError("Délai du challenge dépassé")), CHALLENGE_TIMEOUT_MS)

    function finish(result: string | Error) {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (widget.id) {
        try {
          turnstile.remove(widget.id)
        } catch {
          // widget déjà retiré
        }
      }
      overlay.remove()
      if (typeof result === "string") resolve(result)
      else reject(result)
    }

    widget.id = turnstile.render(overlay.widget, {
      sitekey: SITE_KEY,
      appearance: "interaction-only",
      language: i18n.language?.startsWith("en") ? "en" : "fr",
      callback: (token: string) => finish(token),
      "before-interactive-callback": () => {
        overlay.show()
        clearTimeout(timer)
        timer = setTimeout(() => finish(new SecurityCheckError("Délai du challenge dépassé")), INTERACTIVE_TIMEOUT_MS)
      },
      // Retourner true indique à Turnstile que l'erreur est gérée (pas de boucle de nouvelles tentatives).
      "error-callback": (code: string) => {
        finish(new SecurityCheckError(`Turnstile ${code}`))
        return true
      },
      "expired-callback": () => finish(new SecurityCheckError("Token expiré")),
      "timeout-callback": () => finish(new SecurityCheckError("Challenge expiré")),
      retry: "never",
    })
  })
}

function sessionExpiresAt(): number {
  const match = document.cookie.match(new RegExp(`(?:^|; )${SESSION_EXP_COOKIE}=(\\d+)`))
  return match ? Number(match[1]) : 0
}

/** Session connue et valable encore au moins 60 s. */
function hasValidSession(): boolean {
  return sessionExpiresAt() - 60 > Date.now() / 1000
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

/** À appeler au montage des pages de vérification : résout le challenge en arrière-plan. */
export function prewarmSession(): void {
  if (typeof window === "undefined" || hasValidSession()) return
  ensureSession().catch((err) => console.warn("[session] pré-chauffage échoué", err))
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

  // Pas de session connue : on l'obtient d'abord (ou on attend le pré-chauffage en cours)
  // au lieu de payer un aller-retour 401.
  if (!hasValidSession()) await ensureSession()

  const res = await send()
  if (!(await isSessionRequired(res))) return res

  await ensureSession()
  return send()
}
