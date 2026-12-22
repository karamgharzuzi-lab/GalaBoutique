"use client";

import { useEffect } from "react";
import { ToastProvider } from "@/components/ui/Toast";
import { applyTheme, getSavedThemeKey } from "@/lib/themes";
import Header from "./Header";
import BottomNav from "./BottomNav";

interface StorefrontLayoutProps {
  locale: string;
  children: React.ReactNode;
}

export default function StorefrontLayout({ locale, children }: StorefrontLayoutProps) {
  useEffect(() => {
    applyTheme(getSavedThemeKey(), { instant: true, persist: false });
  }, []);

  return (
    <ToastProvider>
      <div className="gala-bg min-h-screen flex flex-col" style={{ color: "var(--ink)" }}>
        <Header locale={locale} />
        <main className="flex-1 pb-24 md:pb-12">{children}</main>
        <BottomNav locale={locale} />
      </div>
    </ToastProvider>
  );
}
