import { NextResponse } from "next/server"
import {
  isSameOrigin,
  SESSION_COOKIE,
  SESSION_EXP_COOKIE,
  SESSION_TTL_SECONDS,
  signSession,
} from "@/lib/server/api-guard"
import { clientIp, createRateLimiter } from "@/lib/server/rate-limit"
import { verifyTurnstile } from "@/lib/server/turnstile"

const limiter = createRateLimiter([
  { limit: 10, windowMs: 60_000 },
  { limit: 60, windowMs: 60 * 60_000 },
])

function fail(status: number, code: string, headers?: HeadersInit) {
  return NextResponse.json(
    { success: false, code },
    { status, headers: { "Cache-Control": "no-store", ...headers } },
  )
}

/** Émet le cookie de session après validation Turnstile. */
export async function POST(request: Request) {
  if (!isSameOrigin(request.headers)) return fail(403, "ORIGINE_REFUSEE")

  const ip = clientIp(request.headers)
  const { allowed, retryAfter } = limiter.check(ip)
  if (!allowed) return fail(429, "TROP_DE_REQUETES", { "Retry-After": String(retryAfter) })

  let token = ""
  try {
    const body = (await request.json()) as { token?: unknown }
    if (typeof body?.token === "string") token = body.token
  } catch {
    // corps invalide : token vide
  }

  const check = await verifyTurnstile(token, ip)
  if (!check.ok) {
    console.warn(`[session] Turnstile refusé : ${check.reason}`)
    return fail(check.reason === "NOT_CONFIGURED" ? 503 : 403, "VERIFICATION_ECHOUEE")
  }

  const value = signSession()
  if (!value) {
    console.error("[session] API_SESSION_SECRET absent ou trop court (>= 32 caractères requis)")
    return fail(503, "NON_CONFIGURE")
  }

  const res = new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } })
  const secure = process.env.NODE_ENV === "production"
  res.cookies.set(SESSION_COOKIE, value, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/api",
    maxAge: SESSION_TTL_SECONDS,
  })
  // Expiration lisible par le client : lui évite un aller-retour 401 et permet
  // de pré-chauffer la session. Aucune valeur secrète (la signature reste HttpOnly).
  res.cookies.set(SESSION_EXP_COOKIE, value.split(".")[0], {
    httpOnly: false,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  })
  return res
}
