/**
 * Règles de format du NIU (Numéro d'Identifiant Unique, DGI Cameroun).
 * Format officiel : 14 caractères — une lettre, 12 chiffres, une lettre.
 * Identique à NIU_REGEX côté AMAC. Module partagé client / serveur.
 */
export const NIU_LENGTH = 14
export const NIU_REGEX = /^[A-Z]\d{12}[A-Z]$/

/** Majuscules, sans espaces ni tirets : "p0391-0320 2654f" -> "P039103202654F". */
export function normalizeNiu(input: string): string {
  if (!input) return ""
  return input.toUpperCase().replace(/[\s-]+/g, "")
}

export function isNiuFormatValid(niu: string): boolean {
  return NIU_REGEX.test(niu)
}

export type CriterionState = "ok" | "ko" | "pending"

export type NiuCriterionId = "length" | "firstLetter" | "digits" | "lastLetter" | "charset"

export interface NiuCriterion {
  id: NiuCriterionId
  state: CriterionState
}

/**
 * État de chaque critère pour une saisie déjà normalisée.
 * "pending" : pas encore assez de caractères pour juger ; "ko" : déjà violé.
 */
export function niuCriteria(niu: string): NiuCriterion[] {
  const len = niu.length
  const middle = niu.slice(1, 13)

  const length: CriterionState = len === NIU_LENGTH ? "ok" : len > NIU_LENGTH ? "ko" : "pending"
  const firstLetter: CriterionState = len === 0 ? "pending" : /^[A-Z]/.test(niu) ? "ok" : "ko"
  const digits: CriterionState = /\D/.test(middle)
    ? "ko"
    : middle.length === 12
      ? "ok"
      : "pending"
  const lastLetter: CriterionState =
    len < NIU_LENGTH ? "pending" : len === NIU_LENGTH && /[A-Z]$/.test(niu) ? "ok" : "ko"
  const charset: CriterionState = len === 0 ? "pending" : /^[A-Z0-9]+$/.test(niu) ? "ok" : "ko"

  return [
    { id: "length", state: length },
    { id: "firstLetter", state: firstLetter },
    { id: "digits", state: digits },
    { id: "lastLetter", state: lastLetter },
    { id: "charset", state: charset },
  ]
}

export type NiuTypeHint = "PP" | "PM" | "unusual" | null

/**
 * Indication non bloquante déduite de la première lettre :
 * P = personne physique, M = personne morale (convention DGI usuelle).
 */
export function niuTypeHint(niu: string): NiuTypeHint {
  const first = niu.charAt(0)
  if (!/[A-Z]/.test(first)) return null
  if (first === "P") return "PP"
  if (first === "M") return "PM"
  return "unusual"
}

/** "P039103202654F" -> "P0391******54F" (pour les logs). */
export function maskNiu(niu: string): string {
  if (niu.length <= 8) return "*".repeat(niu.length)
  return `${niu.slice(0, 5)}${"*".repeat(niu.length - 8)}${niu.slice(-3)}`
}

/** Réponse publique de /api/verify-niu (liste blanche de champs). */
export type NiuVerificationStatus =
  | "VALIDE"
  | "INTROUVABLE"
  | "FORMAT_INVALIDE"
  | "SERVICE_INDISPONIBLE"
  | "TROP_DE_REQUETES"

export interface NiuVerificationResult {
  status: NiuVerificationStatus
  niu: string
  nomRaisonSociale?: string
  centreRattachement?: string
  checkedAt: string
  retryAfter?: number
}
