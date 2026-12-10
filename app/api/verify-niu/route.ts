import { isNiuFormatValid, maskNiu, normalizeNiu, type NiuVerificationResult } from "@/lib/niu"
import { AmacGatewayError, lookupNiu } from "@/lib/server/amac-gateway"
import { guardApiRequest } from "@/lib/server/api-guard"
import { clientIp, createRateLimiter } from "@/lib/server/rate-limit"

// Chaque appel interroge la DGI via AMAC : 10 requêtes/min et 50/h par IP.
const limiter = createRateLimiter([
  { limit: 25, windowMs: 60_000 },
  { limit: 125, windowMs: 60 * 60_000 },
])

function reply(result: Omit<NiuVerificationResult, "checkedAt">, status: number, headers?: HeadersInit) {
  const body: NiuVerificationResult = { ...result, checkedAt: new Date().toISOString() }
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  })
}

export async function POST(request: Request) {
  const denied = guardApiRequest(request)
  if (denied) return denied

  const { allowed, retryAfter } = limiter.check(clientIp(request.headers))
  if (!allowed) {
    return reply(
      { status: "TROP_DE_REQUETES", niu: "", retryAfter },
      429,
      { "Retry-After": String(retryAfter) },
    )
  }

  let rawNiu: unknown
  try {
    rawNiu = ((await request.json()) as { niu?: unknown })?.niu
  } catch {
    rawNiu = undefined
  }

  const niu = typeof rawNiu === "string" ? normalizeNiu(rawNiu).slice(0, 32) : ""
  if (!isNiuFormatValid(niu)) {
    return reply({ status: "FORMAT_INVALIDE", niu }, 400)
  }

  try {
    const { body } = await lookupNiu(niu)

    console.log(`[v-niu] ${maskNiu(niu)}`, body)

    switch (body.statut) {
      case "VALIDE":
        console.info(`[verify-niu] ${maskNiu(niu)} VALIDE`)
        return reply(
          {
            status: "VALIDE",
            niu: body.donnees?.niu || niu,
            nomRaisonSociale: body.donnees?.nom_raison_sociale_dgi,
            centreRattachement: body.donnees?.centre_rattachement,
          },
          200,
        )
      case "INTROUVABLE":
        console.info(`[verify-niu] ${maskNiu(niu)} INTROUVABLE`)
        return reply({ status: "INTROUVABLE", niu }, 404)
      case "FORMAT_INVALIDE":
        return reply({ status: "FORMAT_INVALIDE", niu }, 400)
      default:
        console.warn(`[verify-niu] ${maskNiu(niu)} statut amont ${body.code_metier}/${body.statut}`)
        return reply({ status: "SERVICE_INDISPONIBLE", niu }, 503)
    }
  } catch (err) {
    console.log(`[v-niu] ${maskNiu(niu)} erreur inattendue`, err)
    if (err instanceof AmacGatewayError) {
      // NOT_CONFIGURED / UNAUTHORIZED : problème de déploiement ou clé révoquée.
      const log = err.code === "NOT_CONFIGURED" || err.code === "UNAUTHORIZED" ? console.error : console.warn
      log(`[verify-niu] ${maskNiu(niu)} ${err.code}: ${err.message}`)
    } else {
      console.error(`[verify-niu] ${maskNiu(niu)} erreur inattendue`, err)
    }
    return reply({ status: "SERVICE_INDISPONIBLE", niu }, 503)
  }
}
