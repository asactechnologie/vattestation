"use client"

import { useTheme as useNextTheme } from "next-themes"
import { DropdownMenu } from "radix-ui"
import {
  Languages,
  Sun,
  Moon,
  ShieldAlert,
  CircleHelp,
  FileSearch,
  FileCheck,
  Menu,
  X,
  Check,
} from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { useHydratedTranslation } from "@/hooks/use-hydrated-translation"
import { cn } from "@/lib/utils"

const menuItemClass =
  "flex w-full cursor-pointer select-none items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-700 outline-none transition-colors data-highlighted:bg-slate-100 dark:text-slate-200 dark:data-highlighted:bg-slate-800"

export function Header() {
  const { t, i18n, isFr } = useHydratedTranslation()
  const { resolvedTheme, setTheme } = useNextTheme()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const isDark = resolvedTheme === "dark"

  const navLinks = [
    { href: "/", label: t("nav.verifyAttestation"), icon: FileCheck, iconClass: "text-primary" },
    { href: "/verifier-niu", label: t("nav.verifyNiu"), icon: FileSearch, iconClass: "text-primary" },
    { href: "/help", label: t("nav.help"), icon: CircleHelp, iconClass: "text-primary" },
    { href: "/security", label: isFr ? "Sécurité" : "Security", icon: ShieldAlert, iconClass: "text-rose-500" },
  ]

  const toggleLanguage = () => {
    const nextLang = isFr ? "en" : "fr"
    i18n.changeLanguage(nextLang)
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur-md">
      <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <div className="flex items-center gap-2">
          <Link href={"/"} className="w-14 h-14 rounded-xl flex items-center justify-center">
            <Image
              src="/assets/logo_asac.png"
              alt="Logo ASAC"
              width={56}
              height={56}
              fetchPriority="high"
              loading="eager"
              className={"h-full w-auto object-center dark:brightness-0 dark:invert"}
            />
          </Link>
          <div>
            <span className="font-bold text-slate-800 dark:text-slate-100 tracking-tight text-base">
              ASAC
            </span>
            <span className="text-[10px] block text-primary font-semibold tracking-widest -mt-1 uppercase">
              v-Attestation
            </span>
          </div>
        </div>

        {/* Mobile: every action grouped in a dropdown menu */}
        <DropdownMenu.Root open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenu.Trigger
            className="sm:hidden p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 border border-border text-slate-700 dark:text-slate-300 transition-colors cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            aria-label={menuOpen ? t("nav.closeMenu") : t("nav.openMenu")}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={10}
              collisionPadding={12}
              className="z-50 w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border border-border bg-background/95 p-1.5 shadow-xl backdrop-blur-md data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
            >
              {navLinks.map(({ href, label, icon: Icon, iconClass }) => {
                const active = pathname === href
                return (
                  <DropdownMenu.Item key={href} asChild>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={cn(menuItemClass, active && "bg-primary/10 text-primary dark:text-primary")}
                    >
                      <Icon className={cn("w-4.5 h-4.5 shrink-0", iconClass)} />
                      <span className="flex-1">{label}</span>
                      {active && <Check className="w-4 h-4 text-primary" />}
                    </Link>
                  </DropdownMenu.Item>
                )
              })}

              <DropdownMenu.Separator className="my-1.5 h-px bg-border" />

              <DropdownMenu.Item className={menuItemClass} onSelect={toggleLanguage}>
                <Languages className="w-4.5 h-4.5 shrink-0 text-primary" />
                <span className="flex-1">{t("app.language")}</span>
                <span className="rounded-lg border border-border bg-slate-100 px-2 py-0.5 text-xs font-bold dark:bg-slate-800">
                  {isFr ? "FR" : "EN"}
                </span>
              </DropdownMenu.Item>

              <DropdownMenu.Item
                className={menuItemClass}
                onSelect={() => setTheme(isDark ? "light" : "dark")}
              >
                {isDark ? (
                  <Sun className="w-4.5 h-4.5 shrink-0 text-amber-500" />
                ) : (
                  <Moon className="w-4.5 h-4.5 shrink-0 text-slate-700 dark:text-slate-300" />
                )}
                <span className="flex-1">{isDark ? t("nav.lightMode") : t("nav.darkMode")}</span>
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        {/* Desktop Action Controls */}
        <div className="hidden sm:flex items-center gap-2">
          {/* NIU Verification Link */}
          <Link
            href="/verifier-niu"
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-850 border border-border text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            title={t("nav.verifyNiu")}
            aria-label={t("nav.verifyNiu")}
          >
            <FileSearch className="w-4 h-4 text-primary" />
            <span className="tracking-wide hidden sm:inline">{t("nav.verifyNiu")}</span>
          </Link>

          {/* Help Link */}
          <Link
            href="/help"
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-850 border border-border text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            title={t("nav.help")}
            aria-label={t("nav.help")}
          >
            <CircleHelp className="w-4 h-4 text-primary" />
            <span className="tracking-wide hidden sm:inline">{t("nav.help")}</span>
          </Link>

          {/* Security Alert Link */}
          <Link
            href="/security"
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-850 border border-border text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            title="Security Center"
          >
            <ShieldAlert className="w-4 h-4 text-rose-500 animate-pulse" />
            <span className="tracking-wide hidden sm:inline">
              {isFr ? "Sécurité" : "Security"}
            </span>
          </Link>

          {/* Language Switcher */}
          <button
            onClick={toggleLanguage}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-850 border border-border text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            aria-label={t("app.language")}
          >
            <Languages className="w-4 h-4 text-primary" />
            <span className="tracking-wide">{isFr ? "EN" : "FR"}</span>
          </button>

          {/* Theme Selector */}
          <button
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-850 border border-border text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            aria-label={t("app.toggleTheme")}
          >
            {resolvedTheme === "dark" ? (
              <Sun className="w-4 h-4 text-amber-500 animate-pulse" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700 dark:text-slate-300" />
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
