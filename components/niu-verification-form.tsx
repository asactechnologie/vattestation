"use client"

import { useMemo, type FormEvent } from "react"
import { Circle, CircleCheck, CircleX, Loader2, ShieldCheck, TriangleAlert, User, Building2 } from "lucide-react"

import { useHydratedTranslation } from "@/hooks/use-hydrated-translation"
import {
  NIU_LENGTH,
  isNiuFormatValid,
  niuCriteria,
  niuTypeHint,
  normalizeNiu,
  type CriterionState,
} from "@/lib/niu"

interface NiuVerificationFormProps {
  value: string
  onChange: (value: string) => void
  isVerifying: boolean
  onSubmit: (niu: string) => void
}

const stateStyles: Record<CriterionState, string> = {
  ok: "text-emerald-600 dark:text-emerald-400",
  ko: "text-rose-600 dark:text-rose-400",
  pending: "text-slate-400 dark:text-slate-500",
}

function CriterionIcon({ state }: { state: CriterionState }) {
  if (state === "ok") return <CircleCheck className="h-4 w-4 shrink-0" aria-hidden />
  if (state === "ko") return <CircleX className="h-4 w-4 shrink-0" aria-hidden />
  return <Circle className="h-4 w-4 shrink-0" aria-hidden />
}

export function NiuVerificationForm({ value, onChange, isVerifying, onSubmit }: NiuVerificationFormProps) {
  const { t } = useHydratedTranslation()

  const niu = normalizeNiu(value)
  const criteria = useMemo(() => niuCriteria(niu), [niu])
  const typeHint = niuTypeHint(niu)
  const isValid = isNiuFormatValid(niu)
  const hasError = criteria.some((c) => c.state === "ko")

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (isValid && !isVerifying) onSubmit(niu)
  }

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-4" noValidate>
      <div className="space-y-1.5">
        <label htmlFor="niu-input" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
          {t("niu.form.label")}
        </label>
        <input
          id="niu-input"
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={NIU_LENGTH + 6}
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          placeholder={t("niu.form.placeholder")}
          aria-invalid={hasError}
          aria-describedby="niu-criteria"
          className={`w-full rounded-xl border bg-slate-100/50 px-4 py-3 font-mono text-base tracking-[0.2em] uppercase transition-all placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:ring-2 focus:outline-none dark:bg-slate-950/50 ${
            hasError
              ? "border-rose-500/60 focus:border-rose-500 focus:ring-rose-500/30"
              : isValid
                ? "border-emerald-500/60 focus:border-emerald-500 focus:ring-emerald-500/30"
                : "border-border focus:border-primary focus:ring-primary/40"
          }`}
        />
        <p className="text-right font-mono text-[11px] text-muted-foreground">
          {niu.length}/{NIU_LENGTH}
        </p>
      </div>

      <ul id="niu-criteria" className="grid gap-1.5 sm:grid-cols-2" aria-live="polite">
        {criteria.map((c) => (
          <li key={c.id} className={`flex items-center gap-2 text-xs font-medium ${stateStyles[c.state]}`}>
            <CriterionIcon state={c.state} />
            <span>{t(`niu.criteria.${c.id}`)}</span>
          </li>
        ))}
      </ul>

      {typeHint === "PP" && (
        <p className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/20 bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-700 dark:text-sky-300">
          <User className="h-3.5 w-3.5" aria-hidden />
          {t("niu.type.PP")}
        </p>
      )}
      {typeHint === "PM" && (
        <p className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/20 bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-700 dark:text-sky-300">
          <Building2 className="h-3.5 w-3.5" aria-hidden />
          {t("niu.type.PM")}
        </p>
      )}
      {typeHint === "unusual" && (
        <p className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
          <TriangleAlert className="h-3.5 w-3.5" aria-hidden />
          {t("niu.type.unusual")}
        </p>
      )}

      <button
        type="submit"
        disabled={!isValid || isVerifying}
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-md shadow-primary/15 transition-all hover:bg-primary/95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isVerifying ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            {t("niu.form.verifying")}
          </>
        ) : (
          <>
            <ShieldCheck className="h-4 w-4" aria-hidden />
            {t("niu.form.submit")}
          </>
        )}
      </button>
    </form>
  )
}
