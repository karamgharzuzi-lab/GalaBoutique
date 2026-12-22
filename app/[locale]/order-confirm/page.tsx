"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import StorefrontLayout from "@/components/storefront/StorefrontLayout";
import { HexBadge } from "@/components/storefront/HexIcon";
import { getOrderById } from "@/lib/orders";
import type { Order } from "@/lib/types";

export default function OrderConfirmPage() {
  const t = useTranslations("orderConfirm");
  const tShip = useTranslations("shipping");
  const locale = useLocale() as "en" | "he";
  const params = useSearchParams();
  const orderId = params.get("id") || "";

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }
    getOrderById(orderId)
      .then((o) => {
        setOrder(o);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [orderId]);

  const shortId = orderId.slice(0, 8).toUpperCase();

  return (
    <StorefrontLayout locale={locale}>
      <div className="max-w-lg mx-auto px-5 py-12 text-center">
        <div className="flex justify-center mb-6">
          <HexBadge inlinePath className="w-20 h-22">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </HexBadge>
        </div>

        <p className="eyebrow mb-2">{locale === "he" ? "אישור הזמנה" : "Confirmation"}</p>
        <h1 className="text-4xl font-black tracking-tight mb-2">{t("title")}</h1>
        <p className="text-sm font-semibold opacity-80 mb-6">{t("subtitle")}</p>

        {shortId && (
          <div className="inline-block gala-pill-esp px-5 py-2 rounded-2xl mb-6">
            <span className="text-[10px] font-bold uppercase tracking-widest block opacity-80">
              {t("orderRef")}
            </span>
            <span className="text-2xl font-black tracking-widest">{shortId}</span>
          </div>
        )}

        <div className="gala-surface rounded-3xl p-5 mb-6 text-sm font-medium leading-relaxed">
          {t("contactMessage")}
        </div>

        {order && !loading && (
          <div className="gala-surface rounded-3xl p-5 text-start mb-6">
            <p className="eyebrow mb-3">{t("orderSummary")}</p>
            <div className="space-y-2 mb-3">
              {order.items.map((item, i) => (
                <div key={i} className="flex justify-between text-sm font-semibold gap-3">
                  <span className="opacity-80 line-clamp-1">
                    {locale === "he" ? item.nameHe : item.nameEn} · {item.size} · {item.color} × {item.qty}
                  </span>
                  <span className="font-black flex-shrink-0">₪{item.subtotal}</span>
                </div>
              ))}
            </div>
            <div className="hairline mb-3" />
            <div className="flex justify-between text-xs font-semibold opacity-75 mb-2">
              <span>
                {t("shippingTo")} {tShip(order.shippingRegion as "north" | "center" | "jish_golan" | "south")}
              </span>
              <span>
                {order.shippingRegion === "north"
                  ? locale === "he" ? "₪40 (ישולם לשליח)" : "₪40 (Paid to courier)"
                  : order.shippingRegion === "center"
                    ? locale === "he" ? "₪50 (ישולם לשליח)" : "₪50 (Paid to courier)"
                    : order.shippingRegion === "jish_golan"
                      ? locale === "he" ? "₪50 (ישולם לשליח)" : "₪50 (Paid to courier)"
                      : order.shippingRegion === "south"
                        ? locale === "he" ? "₪60 (ישולם לשליח)" : "₪60 (Paid to courier)"
                        : locale === "he" ? "ישולם לשליח" : "Paid to courier"}
              </span>
            </div>
            <div className="flex justify-between items-baseline text-base font-black">
              <span>{locale === "he" ? "סה״כ" : "Total"}</span>
              <span className="text-2xl">₪{order.total.toLocaleString()}</span>
            </div>
          </div>
        )}

        <Link
          href={`/${locale}`}
          className="gala-pill-esp w-full h-13 py-3.5 rounded-2xl font-black text-sm inline-flex items-center justify-center"
        >
          {t("continueShopping")}
        </Link>
      </div>
    </StorefrontLayout>
  );
}
