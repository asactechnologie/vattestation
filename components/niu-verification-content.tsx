"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowLeft, FileSearch, History, Search } from "lucide-react"

import { Header } from "@/components/header"
import { SiteFooter } from "@/components/site-footer"
import { NiuVerificationForm } from "@/components/niu-verification-form"
import { NiuVerificationHistory } from "@/components/niu-verification-history"
import { NiuVerificationResult } from "@/components/niu-verification-result"
import { useHydratedTranslation } from "@/hooks/use-hydrated-translation"
import { useNiuHistory } from "@/hooks/use-niu-history"
import { useNiuVerification } from "@/hooks/use-niu-verification"
import { prewarmSession } from "@/lib/api-client"

type Tab = "verify" | "history"

const tabMotion = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.2 },
}

export function NiuVerificationContent() {
  const { t } = useHydratedTranslation()
  const { history, historyReady, addToHistory, removeFromHistory, clearHistory } = useNiuHistory()
  const { state, verify, reset } = useNiuVerification(addToHistory)
  const [activeTab, setActiveTab] = useState<Tab>("verify")
  const [niuInput, setNiuInput] = useState("")

  // Résout le challenge anti-robot en arrière-plan pendant la saisie
  useEffect(() => prewarmSession(), [])

  const handleReverify = (niu: string) => {
    setNiuInput(niu)
    setActiveTab("verify")
    verify(niu)
  }

  const tabClass = (tab: Tab) =>
    `flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition-all ${
      activeTab === tab ? "bg-background text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
    }`

  return (
    <div className="flex min-h-svh flex-col bg-background pb-4 font-sans transition-colors duration-300">
      <Header />

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary transition-all hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span>{t("niu.back")}</span>
          </Link>
        </div>

        <div className="space-y-2 text-center">
          <div className="moving-border-badge h-16 w-16">
            <div className="moving-border-badge-inner h-full w-full justify-center p-0!">
              <FileSearch className="h-7 w-7 text-primary" aria-hidden />
            </div>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">{t("niu.title")}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{t("niu.subtitle")}</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-2xl bg-slate-200/60 p-1.5 dark:bg-slate-800/80">
            <button type="button" onClick={() => setActiveTab("verify")} className={tabClass("verify")}>
              <Search className="h-4 w-4 shrink-0" aria-hidden />
              <span>{t("niu.tabs.verify")}</span>
            </button>
            <button type="button" onClick={() => setActiveTab("history")} className={tabClass("history")}>
              <History className="h-4 w-4 shrink-0" aria-hidden />
              <span>{t("niu.tabs.history")}</span>
              {historyReady && history.length > 0 && (
                <span className="rounded-full bg-primary/10 px-1.5 text-[10px] text-primary">{history.length}</span>
              )}
            </button>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === "verify" ? (
              <motion.div key="verify" {...tabMotion}>
                <NiuVerificationForm
                  value={niuInput}
                  onChange={setNiuInput}
                  isVerifying={state.phase === "loading"}
                  onSubmit={verify}
                />
              </motion.div>
            ) : (
              <motion.div key="history" {...tabMotion}>
                <NiuVerificationHistory
                  history={history}
                  historyReady={historyReady}
                  onReverify={handleReverify}
                  onRemove={removeFromHistory}
                  onClearAll={clearHistory}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {state.phase === "result" && <NiuVerificationResult key="niu-result" result={state.result} onClose={reset} />}
          {state.phase === "error" && (
            <NiuVerificationResult
              key="niu-error"
              result={{ status: "SERVICE_INDISPONIBLE", niu: state.niu, checkedAt: state.at }}
              onClose={reset}
            />
          )}
        </AnimatePresence>

        <p className="text-center text-[11px] leading-relaxed text-muted-foreground">{t("niu.disclaimer")}</p>
      </main>

      <SiteFooter />
    </div>
  )
}
