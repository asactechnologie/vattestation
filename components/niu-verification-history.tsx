"use client"

import { History, Loader2, Trash2 } from "lucide-react"

import { useHydratedTranslation } from "@/hooks/use-hydrated-translation"
import type { NiuHistoryItem } from "@/hooks/use-niu-history"
import { formatDateCmr } from "@/lib/utils"

interface NiuVerificationHistoryProps {
  history: NiuHistoryItem[]
  historyReady: boolean
  onReverify: (niu: string) => void
  onRemove: (id: string) => void
  onClearAll: () => void
}

export function NiuVerificationHistory({
  history,
  historyReady,
  onReverify,
  onRemove,
  onClearAll,
}: NiuVerificationHistoryProps) {
  const { t, i18n } = useHydratedTranslation()

  const handleClearAll = () => {
    if (confirm(t("history.clearConfirm"))) onClearAll()
  }

  return (
    <div className="w-full space-y-4 py-2">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">{t("niu.history.title")}</h3>
          <p className="text-xs text-muted-foreground">{t("niu.history.description")}</p>
        </div>
        {historyReady && history.length > 0 && (
          <button
            onClick={handleClearAll}
            className="flex cursor-pointer items-center gap-1 text-xs font-semibold text-destructive hover:underline"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{t("history.clearAll")}</span>
          </button>
        )}
      </div>

      {!historyReady ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : history.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-slate-500/5 p-6 py-10 text-center dark:bg-slate-400/5">
          <History className="mb-2 h-8 w-8 text-muted-foreground/55" />
          <p className="text-xs font-semibold text-muted-foreground">{t("niu.history.empty")}</p>
        </div>
      ) : (
        <ul className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
          {history.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-slate-100/40 p-3 transition-colors hover:border-primary/20 dark:bg-slate-900/30 dark:hover:border-primary/30"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {item.status === "VALIDE" ? (
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]"
                      title={t("niu.result.VALIDE.title")}
                    />
                  ) : (
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-amber-500 shadow-[0_0_8px_#f59e0b]"
                      title={t("niu.result.INTROUVABLE.title")}
                    />
                  )}
                  <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">{item.niu}</span>
                  {item.status === "INTROUVABLE" && (
                    <span className="rounded border border-amber-500/20 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-amber-600 dark:text-amber-400">
                      {t("niu.result.INTROUVABLE.title")}
                    </span>
                  )}
                </div>
                {item.nomRaisonSociale && (
                  <p className="block truncate text-[10px] font-semibold text-muted-foreground">
                    {item.nomRaisonSociale}
                    {item.centreRattachement ? ` | ${item.centreRattachement}` : ""}
                  </p>
                )}
                <p className="text-[9px] text-muted-foreground">
                  {t("history.date")}: {formatDateCmr(new Date(item.timestamp).toISOString(), i18n.language)}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  onClick={() => onReverify(item.niu)}
                  className="cursor-pointer rounded-lg bg-primary/10 px-2.5 py-1.5 text-[10px] font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  {t("history.reverify")}
                </button>
                <button
                  onClick={() => onRemove(item.id)}
                  className="cursor-pointer rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  title={t("niu.history.remove")}
                  aria-label={t("niu.history.remove")}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
