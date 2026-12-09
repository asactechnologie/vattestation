import type { Metadata } from "next"

import { NiuVerificationContent } from "@/components/niu-verification-content"
import { JsonLd } from "@/components/json-ld"
import { baseOpenGraph, breadcrumbJsonLd } from "@/lib/seo"

const title = "Vérifier un NIU"
const description =
  "Vérifiez la validité d'un Numéro d'Identifiant Unique (NIU) auprès de la DGI : contrôle du format puis consultation du contribuable associé."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/verifier-niu" },
  openGraph: { ...baseOpenGraph, title, description, url: "/verifier-niu" },
}

export default function VerifierNiuPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Accueil", path: "/" },
          { name: title, path: "/verifier-niu" },
        ])}
      />
      <NiuVerificationContent />
    </>
  )
}
