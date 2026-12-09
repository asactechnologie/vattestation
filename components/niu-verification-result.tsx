"use client"

import { useEffect, useRef } from "react"
import { motion } from "framer-motion"
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Fingerprint,
  Landmark,
  SearchX,
  Timer,
  UserRound,
  WifiOff,
  X,
  XCircle,
} from "lucide-react"

import { AsacWatermark } from "@/components/AsacWatermark"
import CmrFlag from "@/components/CmrFlag"
import { useHydratedTranslation } from "@/hooks/use-hydrated-translation"
import type { NiuVerificationResult as Result, NiuVerificationStatus } from "@/lib/niu"
import { formatDateCmr } from "@/lib/utils"

const theme: Record<
  NiuVerificationStatus,
  { Icon: typeof CheckCircle2; icon: string; circle: string; title: string; border: string; alert: string; button: string }
> = {
  VALIDE: {
    Icon: CheckCircle2,
    icon: "text-emerald-500 animate-pulse",
    circle: "bg-emerald-500/10 border-emerald-500/25",
    title: "text-emerald-600 dark:text-emerald-400",
    border: "border-emerald-500/20",
    alert: "",
    button: "bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800",
  },
  INTROUVABLE: {
    Icon: SearchX,
    icon: "text-amber-500",
    circle: "bg-amber-500/10 border-amber-500/25",
    title: "text-amber-600 dark:text-amber-400",
    border: "border-amber-500/20",
    alert: "border-amber-500/20 bg-amber-500/10 text-amber-800 dark:text-amber-300",
    button: "bg-amber-600 hover:bg-amber-700 active:bg-amber-800",
  },
  FORMAT_INVALIDE: {
    Icon: XCircle,
    icon: "text-rose-500",
    circle: "bg-rose-500/10 border-rose-500/25",
    title: "text-rose-600 dark:text-rose-400",
    border: "border-rose-500/20",
    alert: "border-rose-500/20 bg-rose-500/10 text-rose-800 dark:text-rose-300",
    button: "bg-rose-600 hover:bg-rose-700 active:bg-rose-800",
  },
  SERVICE_INDISPONIBLE: {
    Icon: WifiOff,
    icon: "text-slate-500",
    circle: "bg-slate-500/10 border-slate-500/25",
    title: "text-slate-700 dark:text-slate-200",
    border: "border-slate-500/20",
    alert: "border-slate-500/20 bg-slate-500/10 text-slate-700 dark:text-slate-300",
    button: "bg-slate-700 hover:bg-slate-800 active:bg-slate-900",
  },
  TROP_DE_REQUETES: {
    Icon: Timer,
    icon: "text-slate-500",
    circle: "bg-slate-500/10 border-slate-500/25",
    title: "text-slate-700 dark:text-slate-200",
    border: "border-slate-500/20",
    alert: "border-slate-500/20 bg-slate-500/10 text-slate-700 dark:text-slate-300",
    button: "bg-slate-700 hover:bg-slate-800 active:bg-slate-900",
  },
}

function DetailRow({
  icon: Icon,
  label,
  value,
  mono,
  last,
}: {
  icon: typeof Calendar
  label: string
  value?: string
  mono?: boolean
  last?: boolean
}) {
  return (
    <div className={`flex items-center justify-between gap-4 ${last ? "" : "border-b border-border/60 pb-3"}`}>
      <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <Icon className="h-3.5 w-3.5 text-slate-400" aria-hidden />
        {label}
      </span>
      <span
        className={`text-right text-sm font-bold text-slate-800 select-all dark:text-slate-100 ${mono ? "font-mono" : ""}`}
      >
        {value || "—"}
      </span>
    </div>
  )
}

interface NiuVerificationResultProps {
  result: Result
  onClose: () => void
}

/** Modale minimaliste du résultat, alignée sur la vue minimaliste des attestations. */
export function NiuVerificationResult({ result, onClose }: NiuVerificationResultProps) {
  const { t, i18n } = useHydratedTranslation()
  const closeRef = useRef<HTMLButtonElement>(null)
  const { Icon, icon, circle, title, border, alert, button } = theme[result.status]
  const isValid = result.status === "VALIDE"

  // Échap pour fermer, focus sur le bouton principal, défilement de la page bloqué.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKey)
    closeRef.current?.focus()
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="niu-result-title"
        initial={{ scale: 0.9, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.9, y: 20, opacity: 0 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className={`relative w-full max-w-md space-y-6 overflow-hidden rounded-2xl border ${border} bg-white p-6 shadow-2xl max-sm:fixed max-sm:inset-0 max-sm:m-0 max-sm:flex max-sm:h-full max-sm:w-full max-sm:flex-col max-sm:justify-between max-sm:rounded-none md:p-8 dark:bg-slate-900`}
        onClick={(e) => e.stopPropagation()}
      >
        {isValid && (
          <>
            <AsacWatermark />
            <CmrFlag />
          </>
        )}

        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 cursor-pointer rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          title={t("result.close")}
          aria-label={t("result.close")}
        >
          <X className="h-5 w-5" />
        </button>

        <div className="relative flex flex-1 flex-col justify-center space-y-6 max-sm:py-8">
          {/* En-tête de statut */}
          <div className="flex flex-col items-center space-y-3 text-center">
            <div className={`flex h-16 w-16 items-center justify-center rounded-full border ${circle}`}>
              <Icon className={`h-9 w-9 ${icon}`} aria-hidden />
            </div>
            <div className="space-y-1">
              <h4 id="niu-result-title" className={`text-xl font-extrabold ${title}`}>
                {t(`niu.result.${result.status}.title`)}
              </h4>
              {isValid && (
                <p className="text-sm leading-relaxed font-semibold text-slate-500 dark:text-slate-400">
                  {t("niu.result.VALIDE.message")}
                </p>
              )}
            </div>

            {!isValid && (
              <div className={`flex items-center justify-center gap-2 rounded-xl border p-2.5 text-xs font-semibold ${alert}`}>
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
                <span>{t(`niu.result.${result.status}.message`, { seconds: result.retryAfter ?? 60 })}</span>
              </div>
            )}
          </div>

          {/* Carte de détails */}
          <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-5 dark:border-slate-800 dark:bg-slate-800/40">
            {result.niu && <DetailRow icon={Fingerprint} label={t("niu.result.fields.niu")} value={result.niu} mono />}
            {isValid && (
              <>
                <DetailRow icon={UserRound} label={t("niu.result.fields.name")} value={result.nomRaisonSociale} />
                <DetailRow icon={Landmark} label={t("niu.result.fields.center")} value={result.centreRattachement} />
              </>
            )}
            <DetailRow
              icon={Calendar}
              label={t("history.date")}
              value={formatDateCmr(result.checkedAt, i18n.language)}
              last
            />
          </div>
        </div>

        {/* Bouton de fermeture */}
        <div className="relative flex w-full flex-col items-center gap-2 pt-2 max-sm:pb-6">
          <button
            ref={closeRef}
            onClick={onClose}
            className={`w-full cursor-pointer rounded-xl py-3 text-sm font-bold text-white shadow-md transition-all hover:shadow-lg focus:outline-hidden ${button}`}
          >
            {t("result.close")}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
