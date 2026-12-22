"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { getCartCount, setLocale } from "@/lib/cart";
import { THEME_KEYS, THEMES, applyTheme, getSavedThemeKey, type ThemeKey } from "@/lib/themes";
import { HexBadge } from "./HexIcon";

interface HeaderProps {
  locale: string;
}

export default function Header({ locale }: HeaderProps) {
  const t = useTranslations("nav");
  const tCommon = useTranslations("common");
  const router = useRouter();
  const pathname = usePathname();
  const [cartCount, setCartCount] = useState(0);
  const [themeKey, setThemeKey] = useState<ThemeKey>("Ember");

  useEffect(() => {
    setCartCount(getCartCount());
    setThemeKey(getSavedThemeKey());

    const onCart = () => setCartCount(getCartCount());
    const onTheme = (e: Event) => {
      const custom = e as CustomEvent<ThemeKey>;
      if (custom.detail) setThemeKey(custom.detail);
    };

    window.addEventListener("cart-updated", onCart);
    window.addEventListener("theme-updated", onTheme);
    return () => {
      window.removeEventListener("cart-updated", onCart);
      window.removeEventListener("theme-updated", onTheme);
    };
  }, []);

  function switchLocale() {
    const next = locale === "en" ? "he" : "en";
    setLocale(next);
    const newPath = pathname.replace(`/${locale}`, `/${next}`);
    router.push(newPath);
  }

  function cycleTheme() {
    const idx = THEME_KEYS.indexOf(themeKey);
    const next = THEME_KEYS[(idx + 1) % THEME_KEYS.length];
    setThemeKey(next);
    applyTheme(next);
  }

  const base = `/${locale}`;

  return (
    <header
      className="sticky top-0 z-40 backdrop-blur-md"
      style={{
        background: "color-mix(in srgb, var(--bgA) 68%, transparent)",
        borderBottom: "1px solid color-mix(in srgb, var(--ink) 10%, transparent)",
      }}
    >
      <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand hexagon emblem + bold wordmark */}
        <Link href={base} className="flex items-center gap-3 group">
          <HexBadge inlinePath className="w-10 h-11">
            <span className="text-xs font-black tracking-tighter">GB</span>
          </HexBadge>
          <div className="leading-none">
            <span className="block text-lg md:text-xl font-black tracking-tight" style={{ color: "var(--ink)" }}>
              GALABOUTIQUE
            </span>
            <span className="block text-[10px] font-bold tracking-[0.18em] uppercase mt-0.5" style={{ color: "var(--sub)" }}>
              {themeKey}
            </span>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-2">
          {[
            { href: base, label: t("home") },
            { href: `${base}/shop`, label: t("shop") },
            { href: `${base}/cart`, label: t("cart") },
          ].map((item) => {
            const active =
              item.href === base
                ? pathname === base || pathname === `${base}/`
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider transition-transform hover:scale-105"
                style={
                  active
                    ? {
                        background: "var(--esp)",
                        color: "var(--gold)",
                        boxShadow: "0 2.5px 0 color-mix(in srgb, var(--tip) 60%, transparent)",
                      }
                    : {
                        color: "var(--ink)",
                        background: "color-mix(in srgb, #ffffff 30%, transparent)",
                      }
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right console key actions */}
        <div className="flex items-center gap-2">
          {/* Quick colourway cycle button */}
          <button
            type="button"
            onClick={cycleTheme}
            title={`Theme: ${themeKey}`}
            aria-label="Switch colourway theme"
            className="gala-key-circle h-9 px-2.5 rounded-full inline-flex items-center gap-1.5 text-[11px] font-extrabold"
          >
            <span
              className="w-3.5 h-3.5 rounded-full border border-black/15"
              style={{ background: THEMES[themeKey].bgA }}
            />
            <span className="hidden sm:inline">{themeKey}</span>
          </button>

          <button
            type="button"
            onClick={switchLocale}
            className="gala-key-circle w-9 h-9 rounded-full text-[11px] font-black flex items-center justify-center"
            aria-label="Toggle language"
          >
            {tCommon("langToggle")}
          </button>

          <Link
            href={`${base}/cart`}
            className="gala-key-circle relative flex items-center justify-center w-9 h-9 rounded-full"
            aria-label={t("cart")}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" strokeWidth="2.2" stroke="currentColor">
              <path d="M6 2 3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="3" y1="6" x2="21" y2="6" strokeLinecap="round" />
              <path d="M16 10a4 4 0 01-8 0" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {cartCount > 0 && (
              <span
                className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 text-white text-[10px] font-black rounded-full flex items-center justify-center"
                style={{ background: "var(--burnt)" }}
              >
                {cartCount > 9 ? "9+" : cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
