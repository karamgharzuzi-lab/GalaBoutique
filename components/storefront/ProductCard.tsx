"use client";

import Link from "next/link";
import SafeImage, { ImagePlaceholder } from "@/components/ui/SafeImage";
import { useLocale, useTranslations } from "next-intl";
import type { Product } from "@/lib/types";
import { findCollectionPiece } from "@/lib/collection";
import { THEMES, applyTheme } from "@/lib/themes";
import { HexBadge } from "./HexIcon";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const locale = useLocale() as "en" | "he";
  const t = useTranslations("common");

  const name = product.name[locale] || product.name.he || product.name.en;
  const isOutOfStock = product.variants.every((v) => v.quantity === 0);
  const primaryImage = product.images?.[0] || "";
  const piece = findCollectionPiece(product.id);
  const pieceTheme = piece ? THEMES[piece.theme] : null;

  const colors = Array.from(
    new Map(product.variants.map((v) => [v.color, v.colorHex])).entries()
  );

  const prices = product.variants.map((v) => v.salePrice ?? v.price);
  const minPrice = Math.min(...prices);
  const origPrice = Math.max(...product.variants.map((v) => v.price));
  const hasVariantSale = product.variants.some((v) => v.salePrice && v.salePrice < v.price);

  return (
    <Link
      href={`/${locale}/product/${product.id}`}
      onMouseEnter={() => {
        if (piece) applyTheme(piece.theme, { persist: false });
      }}
      onClick={() => {
        if (piece) applyTheme(piece.theme, { persist: true });
      }}
      className="group block gala-surface rounded-3xl p-2.5 transition-transform duration-300 hover:-translate-y-1.5"
    >
      {/* Real boutique photo frame */}
      <div
        className="relative aspect-[3/4] rounded-2xl overflow-hidden"
        style={{ background: "var(--disc)" }}
      >
        <SafeImage
          src={primaryImage}
          alt={name}
          fill
          className="object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.05]"
          sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
          fallback={<ImagePlaceholder iconSize={48} />}
        />

        {/* Subtle bottom gradient for polish */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

        {/* Featured Stage Hexagon Model Number */}
        {piece && (
          <div className="absolute top-2.5 start-2.5 z-20">
            <HexBadge inlinePath className="w-9 h-10">
              <span className="text-[11px] font-black">{piece.num}</span>
            </HexBadge>
          </div>
        )}

        {/* New dot or Sale pill */}
        {piece?.isNew && !hasVariantSale && !isOutOfStock && (
          <span
            className="absolute top-3 end-3 z-20 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider text-white shadow-sm"
            style={{ background: pieceTheme?.burnt ?? "var(--burnt)" }}
          >
            NEW
          </span>
        )}

        {hasVariantSale && !isOutOfStock && (
          <span
            className="absolute top-3 end-3 z-20 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider"
            style={{
              background: "var(--esp)",
              color: "var(--gold)",
              boxShadow: "0 2px 0 color-mix(in srgb, var(--tip) 60%, transparent)",
            }}
          >
            SALE
          </span>
        )}

        {isOutOfStock && (
          <div className="absolute inset-0 z-30 bg-black/40 backdrop-blur-[2px] flex items-center justify-center">
            <span
              className="px-3 py-1 rounded-full bg-white text-xs font-extrabold uppercase shadow"
              style={{ color: "var(--keyInk)" }}
            >
              {t("outOfStock")}
            </span>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="pt-3 pb-1 px-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-sm md:text-base font-extrabold tracking-tight truncate" style={{ color: "var(--ink)" }}>
            {name}
          </p>
          <div className="flex items-baseline gap-1.5 flex-shrink-0">
            <span className="text-sm md:text-base font-black" style={{ color: "var(--ink)" }}>
              ₪{minPrice.toLocaleString()}
            </span>
            {hasVariantSale && origPrice > minPrice && (
              <span className="text-xs line-through opacity-55">₪{origPrice}</span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between mt-1.5">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--sub)" }}>
            {piece ? `${piece.categoryLabel[locale]} · ${piece.colourway[locale]}` : product.category}
          </span>

          {colors.length > 0 && (
            <div className="flex gap-1">
              {colors.slice(0, 4).map(([colorName, hex]) => (
                <span
                  key={colorName}
                  className="w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm"
                  style={{ backgroundColor: hex }}
                  title={colorName}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
