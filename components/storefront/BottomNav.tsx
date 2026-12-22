"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { getCartCount } from "@/lib/cart";

interface BottomNavProps {
  locale: string;
}

export default function BottomNav({ locale }: BottomNavProps) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    setCartCount(getCartCount());
    const handler = () => setCartCount(getCartCount());
    window.addEventListener("cart-updated", handler);
    return () => window.removeEventListener("cart-updated", handler);
  }, []);

  const base = `/${locale}`;

  const links = [
    {
      href: base,
      label: t("home"),
      keyChar: "A",
    },
    {
      href: `${base}/shop`,
      label: t("shop"),
      keyChar: "X",
    },
    {
      href: `${base}/cart`,
      label: t("cart"),
      keyChar: "B",
      badge: cartCount,
    },
  ];

  const isActive = (href: string) => {
    if (href === base) return pathname === base || pathname === `${base}/`;
    return pathname.startsWith(href);
  };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden backdrop-blur-md safe-area-pb"
      style={{
        background: "color-mix(in srgb, var(--bgB) 88%, #ffffff)",
        borderTop: "1px solid color-mix(in srgb, var(--ink) 12%, transparent)",
      }}
    >
      <div className="flex items-center justify-around h-16 px-3">
        {links.map((link) => {
          const active = isActive(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className="relative flex items-center gap-2 px-3.5 py-2 rounded-full transition-transform active:scale-95"
              style={
                active
                  ? {
                      background: "var(--esp)",
                      color: "var(--gold)",
                      boxShadow: "0 2.5px 0 color-mix(in srgb, var(--tip) 60%, transparent)",
                    }
                  : { color: "var(--ink)" }
              }
            >
              <span
                className="relative w-6 h-6 rounded-full bg-white text-[11px] font-black flex items-center justify-center"
                style={{ color: "var(--keyInk)" }}
              >
                {link.keyChar}
                {link.badge ? (
                  <span
                    className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 text-white text-[9px] font-black rounded-full flex items-center justify-center"
                    style={{ background: "var(--burnt)" }}
                  >
                    {link.badge > 9 ? "9+" : link.badge}
                  </span>
                ) : null}
              </span>
              <span className="text-xs font-extrabold uppercase tracking-wide">{link.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
