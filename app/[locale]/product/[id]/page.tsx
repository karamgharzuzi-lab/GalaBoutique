"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import SafeImage, { ImagePlaceholder } from "@/components/ui/SafeImage";
import StorefrontLayout from "@/components/storefront/StorefrontLayout";
import { ProductDetailSkeleton } from "@/components/ui/Skeleton";
import { ToastProvider, useToast } from "@/components/ui/Toast";
import { FeatureIcon, HexBadge, ShippingCubeIcon, TruckIcon } from "@/components/storefront/HexIcon";
import { getStorefrontProductById } from "@/lib/catalog";
import { findCollectionPiece } from "@/lib/collection";
import { THEMES, applyTheme } from "@/lib/themes";
import { addToCart, getCartSubtotal, isWishlisted, toggleWishlist } from "@/lib/cart";
import type { Product, ProductVariant } from "@/lib/types";
import { LETTER_SIZES, NUMBER_SIZES } from "@/lib/types";

const FREE_SHIPPING_THRESHOLD = 500;

function ProductDetailInner({ id, locale }: { id: string; locale: "en" | "he" }) {
  const t = useTranslations("product");
  const tCommon = useTranslations("common");
  const tHome = useTranslations("home");
  const router = useRouter();
  const { toast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [qty, setQty] = useState(1);
  const [imgIdx, setImgIdx] = useState(0);
  const [saved, setSaved] = useState(false);
  const [cartSubtotal, setCartSubtotal] = useState(0);

  const touchStartX = useRef<number>(0);
  const piece = findCollectionPiece(id);
  const pieceTheme = piece ? THEMES[piece.theme] : null;

  useEffect(() => {
    setCartSubtotal(getCartSubtotal());
    setSaved(isWishlisted(id));

    if (piece) {
      applyTheme(piece.theme);
    }

    getStorefrontProductById(id).then((p) => {
      setProduct(p);
      if (p) {
        const colors = Array.from(new Set(p.variants.map((v) => v.color)));
        if (colors[0]) setSelectedColor(colors[0]);
        const avail = p.variants.find((v) => v.quantity > 0);
        if (avail) setSelectedSize(avail.size);
      }
      setLoading(false);
    });
  }, [id, piece]);

  if (loading) return <ProductDetailSkeleton />;
  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 px-4">
        <p className="text-xl font-black">Product not found</p>
        <button
          type="button"
          onClick={() => router.push(`/${locale}/shop`)}
          className="gala-pill-esp px-6 py-3 rounded-full text-xs font-extrabold uppercase"
        >
          Back to Shop
        </button>
      </div>
    );
  }

  const name = product.name[locale] || product.name.en;
  const description = product.description[locale] || product.description.en;

  const colorOptions = Array.from(
    new Map(product.variants.map((v) => [v.color, v.colorHex])).entries()
  );

  const variantsForColor = product.variants.filter((v) => v.color === selectedColor);
  const sizeVariant = (size: string): ProductVariant | undefined =>
    variantsForColor.find((v) => v.size === size);

  const selectedVariant =
    selectedColor && selectedSize
      ? variantsForColor.find((v) => v.size === selectedSize)
      : undefined;

  const unitPrice = selectedVariant
    ? selectedVariant.salePrice ?? selectedVariant.price
    : Math.min(...product.variants.map((v) => v.salePrice ?? v.price));

  const maxQty = selectedVariant ? Math.min(10, selectedVariant.quantity) : 1;
  const lineTotal = unitPrice * qty;
  const isOutOfStock = variantsForColor.every((v) => v.quantity === 0);
  const canAddToCart = Boolean(selectedColor && selectedSize && selectedVariant && selectedVariant.quantity > 0);

  function handleAddToCart() {
    if (!selectedVariant || !product) return;
    addToCart({
      productId: product.id,
      nameEn: product.name.en,
      nameHe: product.name.he,
      size: selectedSize,
      color: selectedColor,
      colorHex: selectedVariant.colorHex,
      qty,
      unitPrice: selectedVariant.salePrice ?? selectedVariant.price,
      imageUrl: product.images[0] || "",
    });
    window.dispatchEvent(new Event("cart-updated"));
    setCartSubtotal(getCartSubtotal());
    toast(locale === "he" ? "הפריט נוסף לסל" : "Added to bag");
  }

  function handleWishlist() {
    if (!product) return;
    const { added } = toggleWishlist(product.id);
    setSaved(added);
    toast(
      added
        ? locale === "he" ? "נשמר במועדפים ♥" : "Saved to wishlist ♥"
        : locale === "he" ? "הוסר מהמועדפים" : "Removed from wishlist"
    );
  }

  function handleSwipeStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
  }

  function handleSwipeEnd(e: React.TouchEvent) {
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) setImgIdx((i) => Math.min(i + 1, (product?.images.length ?? 1) - 1));
      else setImgIdx((i) => Math.max(i - 1, 0));
    }
  }

  const shipPct = Math.min(100, Math.max(12, (cartSubtotal / FREE_SHIPPING_THRESHOLD) * 100));
  const shipsFree = cartSubtotal >= FREE_SHIPPING_THRESHOLD;

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 pt-6 pb-20">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between mb-6">
        <Link
          href={`/${locale}/shop`}
          className="gala-key-circle px-4 h-9 rounded-full inline-flex items-center gap-2 text-xs font-extrabold uppercase"
        >
          <span>←</span>
          <span>{locale === "he" ? "חזרה לחנות" : "Back to Shop"}</span>
        </Link>

        {piece && (
          <span className="gala-pill-esp px-3.5 py-1.5 rounded-xl text-xs font-black tracking-wider">
            #{piece.num} · {piece.colourway[locale].toUpperCase()}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Real Boutique Photo Showcase */}
        <div className="lg:col-span-6">
          <div
            className="gala-surface relative rounded-[2rem] overflow-hidden aspect-[3/4] flex items-center justify-center"
            onTouchStart={handleSwipeStart}
            onTouchEnd={handleSwipeEnd}
            style={{
              background: pieceTheme
                ? `radial-gradient(circle at 50% 44%, ${pieceTheme.glow} 0%, ${pieceTheme.bgB} 55%, ${pieceTheme.bgA} 100%)`
                : "var(--disc)",
            }}
          >
            <SafeImage
              src={product.images[imgIdx]}
              alt={name}
              fill
              className="object-cover object-top"
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              fallback={<ImagePlaceholder iconSize={64} />}
            />

            {piece && (
              <div className="absolute top-4 start-4 z-20">
                <HexBadge inlinePath className="w-12 h-14">
                  <span className="text-sm font-black">{piece.num}</span>
                </HexBadge>
              </div>
            )}
          </div>

          {/* Multi-image thumbnails (for Firestore products with multiple photos) */}
          {product.images.length > 1 && (
            <div className="flex gap-2.5 mt-3 overflow-x-auto scrollbar-hide">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setImgIdx(i)}
                  className={`w-16 h-16 rounded-2xl overflow-hidden border-2 flex-shrink-0 ${
                    i === imgIdx ? "border-white scale-105" : "border-white/40 opacity-75"
                  }`}
                >
                  <SafeImage src={img} alt="" width={64} height={64} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Panel & Console Controls */}
        <div className="lg:col-span-6 space-y-5">
          <div className="gala-surface rounded-[2rem] p-6 md:p-7">
            <p className="eyebrow mb-1.5">
              {piece ? `${piece.categoryLabel[locale]} · ${piece.colourway[locale]}` : product.category}
            </p>
            <h1 className="text-3xl md:text-4xl font-black tracking-tight leading-tight mb-3">
              {name}
            </h1>

            <div className="flex items-baseline gap-3 mb-2">
              <span className="text-3xl font-black">₪{unitPrice.toLocaleString()}</span>
              {selectedVariant?.salePrice && (
                <>
                  <span className="text-base line-through opacity-50">₪{selectedVariant.price}</span>
                  <span className="gala-pill-esp px-2.5 py-0.5 rounded-lg text-[11px] font-black uppercase">
                    {t("saleBadge")}
                  </span>
                </>
              )}
              {isOutOfStock && (
                <span className="ms-auto px-3 py-1 rounded-full bg-white text-xs font-extrabold uppercase" style={{ color: "var(--keyInk)" }}>
                  {tCommon("outOfStock")}
                </span>
              )}
            </div>
            <p className="text-xs font-semibold mb-5" style={{ color: "var(--sub)" }}>
              * {t("priceNoShipping")}
            </p>

            {/* Hexagon Atelier Feature Specs */}
            {piece && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                {piece.features.map((f, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2.5 p-2.5 rounded-2xl"
                    style={{ background: "color-mix(in srgb, #ffffff 68%, transparent)", color: "var(--keyInk)" }}
                  >
                    <HexBadge inlinePath className="w-10 h-11">
                      <FeatureIcon type={f.icon} className="w-4 h-4" />
                    </HexBadge>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold leading-tight">{f.title[locale]}</p>
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-65">{f.sub[locale]}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Color selector */}
            <div className="mb-5">
              <p className="eyebrow mb-2.5">
                {t("selectColor")} — <span className="normal-case font-extrabold">{selectedColor}</span>
              </p>
              <div className="flex gap-2.5 flex-wrap">
                {colorOptions.map(([color, hex]) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => {
                      setSelectedColor(color);
                      setQty(1);
                    }}
                    aria-label={color}
                    className={`w-9 h-9 rounded-full border-4 border-white transition-transform ${
                      selectedColor === color ? "scale-110 ring-2 ring-black/30" : "opacity-80 hover:scale-105"
                    }`}
                    style={{ backgroundColor: hex }}
                    title={color}
                  />
                ))}
              </div>
            </div>

            {/* Size selector */}
            <div className="mb-5">
              <p className="eyebrow mb-2.5">{t("selectSize")}</p>
              <div className="flex flex-wrap gap-2">
                {(product.sizeType === "numbers" ? NUMBER_SIZES : LETTER_SIZES).map((size) => {
                  const v = sizeVariant(size);
                  const available = Boolean(v && v.quantity > 0);
                  if (!v && piece) return null;
                  const chosen = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={!available}
                      onClick={() => {
                        setSelectedSize(size);
                        setQty(1);
                      }}
                      className="h-10 min-w-[48px] px-3 rounded-xl text-sm font-extrabold transition-transform disabled:opacity-35 disabled:line-through disabled:cursor-not-allowed hover:scale-105"
                      style={
                        chosen
                          ? {
                              background: "var(--esp)",
                              color: "var(--gold)",
                              boxShadow: "0 3px 0 color-mix(in srgb, var(--tip) 60%, transparent)",
                            }
                          : {
                              background: "#ffffff",
                              color: "var(--keyInk)",
                              boxShadow: "0 2px 8px color-mix(in srgb, var(--sh) 14%, transparent)",
                            }
                      }
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity + Line Total */}
            {selectedVariant && selectedVariant.quantity > 0 && (
              <div className="flex items-center justify-between gap-4 mb-6">
                <div className="inline-flex items-center bg-white rounded-full p-1 shadow-sm" style={{ color: "var(--keyInk)" }}>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    disabled={qty <= 1}
                    className="w-9 h-9 rounded-full font-black text-lg disabled:opacity-30 hover:bg-black/5"
                  >
                    −
                  </button>
                  <span className="w-9 text-center font-black text-sm">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                    disabled={qty >= maxQty}
                    className="w-9 h-9 rounded-full font-black text-lg disabled:opacity-30 hover:bg-black/5"
                  >
                    +
                  </button>
                </div>

                <div className="text-end">
                  <p className="eyebrow">{t("liveTotal")}</p>
                  <p className="text-2xl font-black">₪{lineTotal.toLocaleString()}</p>
                </div>
              </div>
            )}

            {/* Action Row (Add to Bag + Wishlist) */}
            <div className="flex gap-3">
              <button
                type="button"
                disabled={!canAddToCart}
                onClick={handleAddToCart}
                className="gala-pill-esp flex-1 h-14 rounded-2xl px-5 font-black text-sm tracking-wide flex items-center justify-center gap-3 transition-transform active:scale-95 disabled:opacity-45"
              >
                <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center" style={{ color: "var(--keyInk)" }} aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <path d="M16 10a4 4 0 0 1-8 0" />
                  </svg>
                </span>
                <span>
                  {isOutOfStock ? tCommon("outOfStock") : `${tHome("addToBag")} · ₪${lineTotal.toLocaleString()}`}
                </span>
              </button>

              <button
                type="button"
                onClick={handleWishlist}
                className="gala-key-circle h-14 w-14 rounded-2xl inline-flex items-center justify-center"
                aria-label={tHome("wishlist")}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                </svg>
              </button>
            </div>
          </div>

          {/* Free Shipping Progress Strip */}
          <div className="gala-surface rounded-2xl p-4 flex flex-wrap items-center gap-3">
            <div className="w-10 h-11 flex-shrink-0">
              <ShippingCubeIcon className="w-full h-full" />
            </div>
            <div className="flex-1 min-w-[180px]">
              <div className="relative h-8 rounded-full bg-white p-1 overflow-hidden shadow-sm">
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
                  ₪{cartSubtotal} / <span style={{ color: "var(--gold)" }}>₪{FREE_SHIPPING_THRESHOLD}</span>
                </span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
              <TruckIcon className="w-4 h-4" />
              {shipsFree ? tHome("youShipFree") : tHome("freeShipping")}
            </span>
          </div>

          {/* Description */}
          {description && (
            <div className="gala-surface rounded-2xl p-5">
              <p className="eyebrow mb-2">{t("description")}</p>
              <p className="text-sm font-medium leading-relaxed" style={{ color: "var(--ink)" }}>
                {description}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductPage({ params }: { params: { id: string; locale: string } }) {
  const locale = (useLocale() === "he" ? "he" : "en") as "en" | "he";
  return (
    <StorefrontLayout locale={locale}>
      <ToastProvider>
        <ProductDetailInner id={params.id} locale={locale} />
      </ToastProvider>
    </StorefrontLayout>
  );
}
