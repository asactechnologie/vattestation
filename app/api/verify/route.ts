import { NextResponse } from "next/server"
import { VerificationContext } from "@/lib/strategies/verification-context"
import { guardApiRequest } from "@/lib/server/api-guard"
import { clientIp, createRateLimiter } from "@/lib/server/rate-limit"

const limiter = createRateLimiter([
  { limit: 30, windowMs: 60_000 },
  { limit: 300, windowMs: 60 * 60_000 },
])

export async function POST(request: Request) {
  const denied = guardApiRequest(request)
  if (denied) return denied

  const { allowed, retryAfter } = limiter.check(clientIp(request.headers))
  if (!allowed) {
    return NextResponse.json(
      {
        status: false,
        success: false,
        est_couvert: false,
        statut: {
          code: "INTROUVABLE",
          libelle: "Trop de requêtes",
          motif: `Trop de vérifications. Réessayez dans ${retryAfter} s.`,
        },
        message: `Trop de vérifications. Réessayez dans ${retryAfter} s.`,
        data: [],
      },
      { status: 429, headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" } }
    )
  }

  try {
    const body = await request.json()
    const { info } = body

    if (!info || typeof info !== "string") {
      return NextResponse.json(
        {
          status: false,
          success: false,
          est_couvert: false,
          statut: {
            code: "INTROUVABLE",
            libelle: "Paramètre manquant",
            motif: "Paramètre 'info' requis et doit être une chaîne.",
          },
          message: "Paramètre 'info' requis et doit être une chaîne.",
          data: [],
        },
        { status: 400 }
      )
    }

    // Sanitize input: convert to uppercase and strip all spaces and hyphens
    const sanitizedInfo = info.toUpperCase().replace(/[\s-]+/g, "")

    const context = new VerificationContext()
    const result = await context.verify(sanitizedInfo)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error("Proxy verification error:", error)
    return NextResponse.json(
      {
        status: false,
        success: false,
        est_couvert: false,
        statut: {
          code: "INTROUVABLE",
          libelle: "Erreur serveur",
          motif: error.message || "Erreur lors de la communication avec le serveur d'ASAC.",
        },
        message: error.message || "Erreur lors de la communication avec le serveur d'ASAC.",
        data: [],
      },
      { status: 500 }
    )
  }
}
