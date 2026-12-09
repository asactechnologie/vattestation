/**
 * Client serveur de la gateway partenaire AMAC (signature HMAC-SHA256).
 *
 * SERVEUR UNIQUEMENT : ce module lit les credentials partenaire. Ne jamais
 * l'importer depuis un composant client ("use client").
 *
 * Chaîne signée (cf. AMAC partner-hmac.guard.ts) :
 *   METHOD \n PATH \n TIMESTAMP \n NONCE \n CLIENT_ID
 * PATH = chemin complet (préfixe /api/v1 inclus), sans query string.
 */
import crypto from "node:crypto"

export class AmacGatewayError extends Error {
  constructor(
    public readonly code: "NOT_CONFIGURED" | "NETWORK" | "UNAUTHORIZED" | "UPSTREAM",
    message: string,
    public readonly httpStatus?: number,
  ) {
    super(message)
    this.name = "AmacGatewayError"
  }
}

interface GatewayConfig {
  baseUrl: string
  clientId: string
  clientSecret: string
  timeoutMs: number
}

function readConfig(): GatewayConfig {
  const baseUrl = process.env.AMAC_GATEWAY_URL
  const clientId = process.env.AMAC_GATEWAY_CLIENT_ID
  const clientSecret = process.env.AMAC_GATEWAY_CLIENT_SECRET
  if (!baseUrl || !clientId || !clientSecret) {
    throw new AmacGatewayError(
      "NOT_CONFIGURED",
      "AMAC_GATEWAY_URL, AMAC_GATEWAY_CLIENT_ID et AMAC_GATEWAY_CLIENT_SECRET doivent être définis.",
    )
  }
  const timeoutMs = Number(process.env.AMAC_GATEWAY_TIMEOUT_MS) || 10_000
  return { baseUrl: baseUrl.replace(/\/+$/, ""), clientId, clientSecret, timeoutMs }
}

export function signRequest(
  method: string,
  path: string,
  clientId: string,
  clientSecret: string,
  timestamp = Math.floor(Date.now() / 1000).toString(),
  nonce: string = crypto.randomUUID(),
): Record<string, string> {
  const payload = [method.toUpperCase(), path, timestamp, nonce, clientId].join("\n")
  const signature = crypto.createHmac("sha256", clientSecret).update(payload).digest("hex")
  return {
    "X-Client-Id": clientId,
    "X-Timestamp": timestamp,
    "X-Nonce": nonce,
    "X-Signature": signature,
  }
}

/** Réponse normalisée de la gateway AMAC. */
export interface GatewayResponse<T> {
  succes: boolean
  code_metier: string
  statut: string
  message: string
  donnees: T | null
  erreurs: unknown[]
}

async function signedGet<T>(
  path: string,
  query: Record<string, string>,
): Promise<{ httpStatus: number; body: GatewayResponse<T> }> {
  const config = readConfig()
  const url = new URL(`${config.baseUrl}${path}`)
  for (const [key, value] of Object.entries(query)) url.searchParams.set(key, value)

  let res: Response
  try {
    res = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...signRequest("GET", url.pathname, config.clientId, config.clientSecret),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(config.timeoutMs),
    })
  } catch (err) {
    throw new AmacGatewayError("NETWORK", `Gateway AMAC injoignable : ${(err as Error).message}`)
  }

  if (res.status === 401 || res.status === 403) {
    throw new AmacGatewayError(
      "UNAUTHORIZED",
      `Gateway AMAC a refusé les credentials (HTTP ${res.status}).`,
      res.status,
    )
  }

  let body: GatewayResponse<T>
  try {
    body = (await res.json()) as GatewayResponse<T>
  } catch {
    throw new AmacGatewayError("UPSTREAM", `Réponse non JSON (HTTP ${res.status}).`, res.status)
  }
  if (!body || typeof body.statut !== "string") {
    // Un 404 sans réponse normalisée = route inconnue côté AMAC (souvent /api/v1 absent de l'URL).
    const hint =
      res.status === 404
        ? ` Route introuvable : ${url.pathname}. AMAC_GATEWAY_URL doit inclure le préfixe /api/v1.`
        : ""
    throw new AmacGatewayError("UPSTREAM", `Réponse inattendue (HTTP ${res.status}).${hint}`, res.status)
  }
  return { httpStatus: res.status, body }
}

export interface NiuLookupData {
  niu: string
  nom_raison_sociale_dgi: string
  centre_rattachement: string
}

/** GET {AMAC_GATEWAY_URL}/gateway/dgi/niu/lookup?niu=… (scope dgi:niu:lookup). */
export function lookupNiu(niu: string) {
  return signedGet<NiuLookupData>("/gateway/dgi/niu/lookup", { niu })
}
