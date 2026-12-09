import { useCallback, useState } from "react"
import { normalizeNiu, type NiuVerificationResult } from "@/lib/niu"

type State =
  | { phase: "idle" }
  | { phase: "loading"; niu: string }
  | { phase: "result"; result: NiuVerificationResult }
  | { phase: "error"; niu: string; at: string }

export function useNiuVerification(onResult?: (result: NiuVerificationResult) => void) {
  const [state, setState] = useState<State>({ phase: "idle" })

  const verify = async (input: string) => {
    const niu = normalizeNiu(input)
    if (!niu) return
    setState({ phase: "loading", niu })
    try {
      const res = await fetch("/api/verify-niu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ niu }),
      })
      const result = (await res.json()) as NiuVerificationResult
      if (!result?.status) throw new Error("Réponse inattendue")
      setState({ phase: "result", result })
      onResult?.(result)
    } catch (err) {
      console.error(err)
      setState({ phase: "error", niu, at: new Date().toISOString() })
    }
  }

  const reset = useCallback(() => setState({ phase: "idle" }), [])

  return { state, verify, reset }
}
