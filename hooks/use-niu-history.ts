"use client"

import { useCallback, useSyncExternalStore } from "react"
import type { NiuVerificationResult } from "@/lib/niu"

/** Seuls les verdicts définitifs sont historisés (pas les erreurs transitoires). */
export type NiuHistoryStatus = "VALIDE" | "INTROUVABLE"

export interface NiuHistoryItem {
  id: string
  niu: string
  timestamp: number
  status: NiuHistoryStatus
  nomRaisonSociale?: string
  centreRattachement?: string
}

const STORAGE_KEY = "asac_niu_history"
const MAX_ITEMS = 50
const CHANGE_EVENT = "asac-niu-history-change"
const EMPTY: NiuHistoryItem[] = []

// Cache du dernier parse : getSnapshot doit renvoyer une référence stable.
let cachedRaw: string | null = null
let cachedItems: NiuHistoryItem[] = EMPTY

function readSnapshot(): NiuHistoryItem[] {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    return cachedItems
  }
  if (raw === cachedRaw) return cachedItems
  cachedRaw = raw
  try {
    const parsed = raw ? JSON.parse(raw) : []
    cachedItems = Array.isArray(parsed) ? parsed : EMPTY
  } catch (error) {
    console.error("Failed to load NIU history from localStorage:", error)
    cachedItems = EMPTY
  }
  return cachedItems
}

function write(items: NiuHistoryItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  } catch (error) {
    console.error("Failed to save NIU history to localStorage:", error)
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onChange()
  }
  window.addEventListener("storage", onStorage) // autres onglets
  window.addEventListener(CHANGE_EVENT, onChange) // onglet courant
  return () => {
    window.removeEventListener("storage", onStorage)
    window.removeEventListener(CHANGE_EVENT, onChange)
  }
}

// null côté serveur et pendant l'hydratation : l'historique n'est pas encore lu.
const getServerSnapshot = () => null

export function useNiuHistory() {
  const snapshot = useSyncExternalStore<NiuHistoryItem[] | null>(subscribe, readSnapshot, getServerSnapshot)
  const history = snapshot ?? EMPTY

  const addToHistory = useCallback((result: NiuVerificationResult) => {
    if (result.status !== "VALIDE" && result.status !== "INTROUVABLE") return
    const item: NiuHistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
      niu: result.niu,
      timestamp: Date.now(),
      status: result.status,
      nomRaisonSociale: result.nomRaisonSociale,
      centreRattachement: result.centreRattachement,
    }
    const current = readSnapshot()
    write([item, ...current.filter((i) => i.niu !== item.niu)].slice(0, MAX_ITEMS))
  }, [])

  const removeFromHistory = useCallback((id: string) => {
    write(readSnapshot().filter((i) => i.id !== id))
  }, [])

  const clearHistory = useCallback(() => write([]), [])

  return {
    history,
    historyReady: snapshot !== null,
    addToHistory,
    removeFromHistory,
    clearHistory,
  }
}
