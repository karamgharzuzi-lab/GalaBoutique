"use client";

import { useEffect, useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import StorefrontLayout from "@/components/storefront/StorefrontLayout";
import { ToastProvider, useToast } from "@/components/ui/Toast";
import { ShippingCubeIcon, TruckIcon } from "@/components/storefront/HexIcon";
import {
  getCart,
  updateCartItemQty,
  removeFromCart,
  clearCart,
  getShippingRegion,
  setShippingRegion,
  type CartItem,
} from "@/lib/cart";
import { getShippingConfig } from "@/lib/shipping";
import { submitOrder } from "@/lib/orders";
import type { ShippingConfig, ShippingRegion } from "@/lib/types";

const REGIONS: ShippingRegion[] = ["north", "center", "jish_golan", "south"];

const schema = (t: (k: string) => string) =>
  z.object({
    name: z.string().min(1, t("required")),
    phone: z.string().regex(/^(\+972|0)(5[0-9])[0-9]{7}$/, t("invalidPhone")),
    address: z.string().min(1, t("required")),
    notes: z.string().optional(),
  });

type FormValues = { name: string; phone: string; address: string; notes?: string };

function CartInner() {
  const t = useTranslations("cart");
  const tShip = useTranslations("shipping");
  const tCommon = useTranslations("common");
  const tHome = useTranslations("home");
  const locale = useLocale() as "en" | "he";
  const router = useRouter();
  const { toast } = useToast();

  const [items, setItems] = useState<CartItem[]>([]);
  const [config, setConfig] = useState<ShippingConfig | null>(null);
  const [region, setRegion] = useState<ShippingRegion>("center");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema((k) => t(k as Parameters<typeof t>[0]))),
  });

  useEffect(() => {
    setItems(getCart());
    setRegion(getShippingRegion() as ShippingRegion);
    getShippingConfig().then(setConfig);
  }, []);

  const threshold = config?.freeShippingThreshold ?? 500;
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
  const shippingCost = 0; // Cash-to-courier on delivery
  const total = subtotal;

  const currentShippingPrice =
    subtotal >= threshold
      ? 0
      : region === "north"
        ? config?.north ?? 40
        : region === "center"
          ? config?.center ?? 50
          : region === "jish_golan"
            ? 50
            : region === "south"
              ? config?.south ?? 60
              : 0;

  const totalIncludingShipping = total + currentShippingPrice;
  const shipPct = Math.min(100, Math.max(12, (subtotal / threshold) * 100));
  const shipsFree = subtotal >= threshold;

  function refreshCart() {
    setItems(getCart());
    window.dispatchEvent(new Event("cart-updated"));
  }

  function changeQty(item: CartItem, delta: number) {
    updateCartItemQty(item.productId, item.size, item.color, item.qty + delta);
    refreshCart();
  }

  function remove(item: CartItem) {
    removeFromCart(item.productId, item.size, item.color);
    refreshCart();
  }

  function changeRegion(r: ShippingRegion) {
    setRegion(r);
    setShippingRegion(r);
  }

  async function onSubmit(values: FormValues) {
    if (!config) return;
    setSubmitting(true);

    const orderItems = items.map((item) => ({
      productId: item.productId,
      nameEn: item.nameEn,
      nameHe: item.nameHe,
      size: item.size,
      color: item.color,
      colorHex: item.colorHex,
      qty: item.qty,
      unitPrice: item.unitPrice,
      subtotal: item.unitPrice * item.qty,
    }));

    const { orderId, error } = await submitOrder({
      customer: {
        name: values.name,
        phone: values.phone,
        address: values.address,
        notes: values.notes || "",
      },
      items: orderItems,
      shippingRegion: region,
      shippingCost,
      subtotal,
      total,
      locale,
    });

    setSubmitting(false);

    if (error) {
      if (error.startsWith("STOCK_ERROR:")) {
        const [, name, size] = error.split(":");
        toast(t("stockError").replace("{name}", name).replace("{size}", size), "error");
      } else {
        toast(tCommon("error"), "error");
      }
      return;
    }

    clearCart();
    window.dispatchEvent(new Event("cart-updated"));
    router.push(`/${locale}/order-confirm?id=${orderId}`);
  }

  const regionLabels: Record<ShippingRegion, string> = {
    north: tShip("northPrice"),
    center: tShip("centerPrice"),
    jish_golan: tShip("jishGolanPrice"),
    south: tShip("southPrice"),
  };

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 pt-14 pb-24">
        <div className="gala-surface rounded-[2rem] p-10 text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16">
            <ShippingCubeIcon className="w-full h-full" />
          </div>
          <h1 className="text-3xl font-black tracking-tight">{t("empty")}</h1>
          <p className="text-sm max-w-xs" style={{ color: "var(--sub)" }}>
            {t("emptyDesc")}
          </p>
          <div className="flex gap-3 mt-2">
            <Link
              href={`/${locale}`}
              className="gala-pill-esp px-6 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider"
            >
              {locale === "he" ? "תצוגת הקולקציה" : "Explore Lookbook"}
            </Link>
            <Link
              href={`/${locale}/shop`}
              className="gala-key-circle px-6 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider"
            >
              {t("continueShopping")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 pt-8 pb-24">
      <div className="flex items-end justify-between mb-6">
        <div>
          <p className="eyebrow mb-1">{t("title")}</p>
          <h1 className="text-4xl font-black tracking-tight leading-none" style={{ color: "var(--pale)" }}>
            {locale === "he" ? "הסל שלך" : "YOUR BAG"}
          </h1>
        </div>
        <Link
          href={`/${locale}/shop`}
          className="gala-key-circle px-4 h-9 rounded-full inline-flex items-center text-xs font-extrabold"
        >
          + {t("continueShopping")}
        </Link>
      </div>

      {/* Aero Drift Free Shipping Progress Bar */}
      <div className="gala-surface rounded-2xl p-4 mb-6 flex flex-wrap items-center gap-3">
        <div className="w-11 h-12 flex-shrink-0">
          <ShippingCubeIcon className="w-full h-full" />
        </div>
        <div className="flex-1 min-w-[200px]">
          <div className="relative h-9 rounded-full bg-white p-1 overflow-hidden shadow-sm">
            <div
              className="relative h-full rounded-full transition-all duration-700 overflow-hidden"
              style={{ width: `${shipPct}%`, background: "var(--esp)" }}
            >
              <span className="absolute right-0 inset-y-0 w-4 rounded-r-full" style={{ background: "var(--tip)" }} />
            </div>
            <span
              dir="ltr"
              className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-black px-2 py-0.5 rounded-full"
              style={{
                color: "#ffffff",
                background: "color-mix(in srgb, var(--esp) 84%, transparent)",
              }}
            >
              ₪{subtotal} / <span style={{ color: "var(--gold)" }}>₪{threshold}</span>
            </span>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-sm font-extrabold">
          <TruckIcon className="w-5 h-5" />
          {shipsFree ? tHome("youShipFree") : tHome("freeShipping")}
        </span>
      </div>

      {/* Shipping Rates Info Note */}
      <div className="gala-surface rounded-2xl p-4 mb-6 text-xs space-y-2">
        <p className="font-extrabold text-[11px] tracking-widest uppercase" style={{ color: "var(--sub)" }}>
          {locale === "he" ? "הערה לגבי משלוח" : "Shipping Information"}
        </p>
        <p className="leading-relaxed opacity-85">{tShip("shippingNote")}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 font-bold">
          <span>• {tShip("northPrice")}</span>
          <span>• {tShip("jishGolanPrice")}</span>
          <span>• {tShip("centerPrice")}</span>
          <span>• {tShip("southPrice")}</span>
        </div>
      </div>

      {/* Cart Items */}
      <div className="space-y-3 mb-7">
        {items.map((item) => (
          <div
            key={`${item.productId}-${item.size}-${item.color}`}
            className="gala-surface rounded-2xl p-3.5 flex gap-4 items-center"
          >
            <div
              className="w-20 h-24 flex-shrink-0 rounded-xl overflow-hidden flex items-center justify-center p-1.5"
              style={{ background: "var(--disc)" }}
            >
              {item.imageUrl.startsWith("/images/collection/") ? (
                <img
                  src={item.imageUrl}
                  alt={locale === "he" ? item.nameHe : item.nameEn}
                  className="h-full w-auto object-contain"
                />
              ) : (
                <SafeImage
                  src={item.imageUrl}
                  alt={locale === "he" ? item.nameHe : item.nameEn}
                  width={80}
                  height={96}
                  className="object-cover w-full h-full"
                />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <p className="font-black text-base leading-snug truncate">
                {locale === "he" ? item.nameHe : item.nameEn}
              </p>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="px-2 py-0.5 rounded-md bg-white text-[11px] font-black uppercase" style={{ color: "var(--keyInk)" }}>
                  {item.size}
                </span>
                <span
                  className="w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm"
                  style={{ backgroundColor: item.colorHex }}
                />
                <span className="text-xs font-bold opacity-75">{item.color}</span>
              </div>
              <div className="flex items-center justify-between mt-3">
                <p className="text-base font-black">₪{(item.unitPrice * item.qty).toLocaleString()}</p>
                <div className="inline-flex items-center bg-white rounded-full p-0.5 shadow-sm" style={{ color: "var(--keyInk)" }}>
                  <button
                    type="button"
                    onClick={() => changeQty(item, -1)}
                    disabled={item.qty <= 1}
                    aria-label="Decrease"
                    className="w-7 h-7 font-black disabled:opacity-30 rounded-full hover:bg-black/5"
                  >
                    −
                  </button>
                  <span className="text-xs font-black w-6 text-center">{item.qty}</span>
                  <button
                    type="button"
                    onClick={() => changeQty(item, 1)}
                    disabled={item.qty >= 10}
                    aria-label="Increase"
                    className="w-7 h-7 font-black disabled:opacity-30 rounded-full hover:bg-black/5"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => remove(item)}
              className="self-start gala-key-circle w-8 h-8 rounded-full text-xs font-black flex items-center justify-center"
              aria-label={t("remove")}
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {/* Region selector */}
      <div className="mb-6">
        <p className="eyebrow mb-3">{t("shipping")}</p>
        <div className="grid grid-cols-2 gap-2.5">
          {REGIONS.map((r) => {
            const active = region === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => changeRegion(r)}
                className="py-3 px-3 rounded-2xl text-xs font-extrabold text-center transition-transform hover:scale-[1.01]"
                style={
                  active
                    ? {
                        background: "var(--esp)",
                        color: "var(--gold)",
                        boxShadow: "0 3px 0 color-mix(in srgb, var(--tip) 60%, transparent)",
                      }
                    : {
                        background: "color-mix(in srgb, #ffffff 82%, transparent)",
                        color: "var(--keyInk)",
                      }
                }
              >
                {regionLabels[r]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary */}
      <div className="gala-surface rounded-3xl p-5 mb-6 space-y-2.5">
        <div className="flex justify-between text-sm font-semibold opacity-80">
          <span>{t("subtotal")}</span>
          <span>₪{subtotal.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-sm font-semibold opacity-80">
          <span>{t("shipping")}</span>
          <span className="font-extrabold">
            {shipsFree ? tCommon("freeShipping") : tShip("payToCourier")}
          </span>
        </div>
        <div className="hairline" />
        <div className="flex justify-between items-baseline pt-1">
          <span className="text-base font-black">{t("total")}</span>
          <span className="text-3xl font-black">₪{total.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-xs font-semibold opacity-70">
          <span>{t("totalIncludingShipping")}</span>
          <span>₪{totalIncludingShipping.toLocaleString()}</span>
        </div>
      </div>

      {/* Order Form */}
      {!showForm ? (
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="gala-pill-esp w-full h-14 rounded-2xl font-black text-sm tracking-wide flex items-center justify-center gap-3"
        >
          <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center" style={{ color: "var(--keyInk)" }} aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </span>
          <span>{t("confirmOrder")}</span>
        </button>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="gala-surface rounded-3xl p-6 space-y-4">
          <div>
            <p className="eyebrow mb-1">{t("orderForm")}</p>
            <h2 className="text-2xl font-black">{locale === "he" ? "פרטי משלוח" : "Delivery Details"}</h2>
          </div>

          {[
            { key: "name", label: t("fullName"), type: "text", hint: "" },
            { key: "phone", label: t("phone"), type: "tel", hint: t("phoneHint") },
            { key: "address", label: t("address"), type: "text", hint: "" },
          ].map(({ key, label, type, hint }) => (
            <div key={key}>
              <label className="block text-xs font-extrabold tracking-wider uppercase mb-1.5 opacity-80">
                {label}
              </label>
              <input
                type={type}
                {...register(key as keyof FormValues)}
                className="w-full rounded-xl px-4 py-3 text-sm font-semibold bg-white border border-black/10 focus:outline-none focus:ring-2"
                style={{ color: "var(--keyInk)" }}
              />
              {hint && <p className="text-xs opacity-65 mt-1">{hint}</p>}
              {errors[key as keyof FormValues] && (
                <p className="text-xs font-bold text-red-600 mt-1">
                  {errors[key as keyof FormValues]?.message}
                </p>
              )}
            </div>
          ))}

          <div>
            <label className="block text-xs font-extrabold tracking-wider uppercase mb-1.5 opacity-80">
              {t("notes")}
            </label>
            <textarea
              {...register("notes")}
              rows={2}
              className="w-full rounded-xl px-4 py-3 text-sm font-semibold bg-white border border-black/10 focus:outline-none focus:ring-2 resize-none"
              style={{ color: "var(--keyInk)" }}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="gala-pill-esp w-full h-14 rounded-2xl font-black text-sm tracking-wide disabled:opacity-50"
          >
            {submitting ? t("submitting") : t("submitOrder")}
          </button>
        </form>
      )}
    </div>
  );
}

export default function CartPage() {
  const locale = useLocale();
  return (
    <StorefrontLayout locale={locale}>
      <ToastProvider>
        <CartInner />
      </ToastProvider>
    </StorefrontLayout>
  );
}
