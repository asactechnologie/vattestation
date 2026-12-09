"use client"

import { useState } from "react"
import { useTranslation } from "react-i18next"
import Link from "next/link"
import { Search, Shield, Loader2, AlertCircle, FileSearch } from "lucide-react"
import { Button } from "./ui/button"

interface ManualSearchProps {
  queryInput: string
  setQueryInput: (val: string) => void
  isVerifying: boolean
  onSearch: (val: string) => void
  onReset: () => void
}

export function ManualSearch({
  queryInput,
  setQueryInput,
  isVerifying,
  onSearch,
  onReset,
}: ManualSearchProps) {
  const { t } = useTranslation()
  const [validationError, setValidationError] = useState("")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!queryInput.trim()) {
      setValidationError(t("manual.validationError"))
      return
    }
    setValidationError("")
    onSearch(queryInput)
  }

  const handleClear = () => {
    setQueryInput("")
    setValidationError("")
    onReset()
  }

  return (
    <div className="w-full space-y-4 py-2">
      {/* Information text */}
      <div className="space-y-1.5 text-center md:text-left">
        <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
          {t("manual.title")}
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t("manual.description")}
        </p>
      </div>

      {/* Verification Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-3">
          <div>
            <label
              htmlFor="info-input"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t("manual.immatriculationLabel")} / {t("manual.chassisLabel")}
            </label>
            <div className="relative">
              <input
                id="info-input"
                type="text"
                className="dark:placeholder:text-slate-650 w-full rounded-xl border border-border bg-slate-100/50 py-3 pr-10 pl-4 text-sm transition-all placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/40 focus:outline-none dark:bg-slate-950/50"
                placeholder={t("manual.searchPlaceholder")}
                value={queryInput}
                onChange={(e) => {
                  setQueryInput(e.target.value)
                  if (e.target.value) setValidationError("")
                }}
              />
              <Search className="absolute top-3.5 right-3.5 h-4 w-4 text-muted-foreground" />
            </div>
            {validationError && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-destructive">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {validationError}
              </p>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-2">
          <Button
            type="submit"
            disabled={isVerifying}
            className="flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-md shadow-primary/15 transition-all hover:bg-primary/95"
          >
            {isVerifying ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{t("result.checking")}</span>
              </>
            ) : (
              <>
                <Shield className="h-4 w-4" />
                <span>{t("manual.submit")}</span>
              </>
            )}
          </Button>

          {queryInput && (
            <button
              type="button"
              onClick={handleClear}
              className="h-11 shrink-0 cursor-pointer rounded-xl border border-border px-4 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900"
            >
              {t("manual.clear")}
            </button>
          )}
        </div>

        {/* Lien vers la vérification de NIU */}
        <Link href="/verifier-niu" className={"flex items-center gap-2 justify-center"}>
          <Button variant={"link"}>
            <FileSearch className="h-4 w-4" aria-hidden />
            {t("nav.verifyNiu")}
          </Button>
        </Link>
      </form>
    </div>
  )
}
