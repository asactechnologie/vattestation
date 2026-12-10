"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Check, Share2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface ShareResultButtonProps {
  /** Critère de recherche déjà normalisé (plaque ou châssis). */
  query: string
  /** compact : en-tête de la vue détaillée ; block : actions de la vue modale. */
  variant?: "compact" | "block"
  className?: string
}

/**
 * Partage le lien `/?q=<critère>` : à l'ouverture, le dashboard relance la
 * vérification. Feuille de partage native si disponible, sinon copie du lien.
 */
export function ShareResultButton({ query, variant = "compact", className }: ShareResultButtonProps) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  if (!query) return null

  const handleShare = async () => {
    const url = `${window.location.origin}/?q=${encodeURIComponent(query)}`

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: t("result.shareTitle"),
          text: t("result.shareText", { query }),
          url,
        })
        return
      } catch (err) {
        // Annulation par l'utilisateur : rien à faire.
        if (err instanceof DOMException && err.name === "AbortError") return
        // Autre échec (ex. permission) : on se rabat sur la copie.
      }
    }

    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt(t("result.share"), url)
    }
  }

  const Icon = copied ? Check : Share2
  const label = copied ? t("result.linkCopied") : t("result.share")

  return (
    <button
      type="button"
      onClick={handleShare}
      data-umami-event="share-result"
      data-umami-event-plate={query}
      aria-live="polite"
      className={cn(
        "flex cursor-pointer items-center justify-center gap-1.5 text-xs font-bold shadow-xs transition-all",
        variant === "block"
          ? "flex-1 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200"
          : "shrink-0 rounded-lg border border-primary/20 bg-primary/10 px-3 py-1.5 text-primary hover:bg-primary/20",
        className,
      )}
    >
      <Icon className={cn(variant === "block" ? "h-4 w-4" : "h-3.5 w-3.5", copied ? "text-emerald-600" : "text-primary")} />
      {variant === "block" ? (
        <span>{label}</span>
      ) : (
        <span className={copied ? undefined : "hidden sm:inline"}>{label}</span>
      )}
    </button>
  )
}
