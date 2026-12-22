"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import StorefrontLayout from "@/components/storefront/StorefrontLayout";
import ProductCard from "@/components/storefront/ProductCard";
import { ProductCardSkeleton } from "@/components/ui/Skeleton";
import { getStorefrontProducts } from "@/lib/catalog";
import { getCategories } from "@/lib/categories";
import { GALA_COLLECTION } from "@/lib/collection";
import { THEMES, applyTheme } from "@/lib/themes";
import type { Product, CategoryItem } from "@/lib/types";
import { DEFAULT_CATEGORIES } from "@/lib/types";

const QUICK_SIZES = ["XS", "S", "M", "L", "XL", "36", "38", "40", "42", "44"];

export default function ShopPage() {
  const t = useTranslations("shop");
  const tCat = useTranslations("categories");
  const tCommon = useTranslations("common");
  const locale = useLocale() as "en" | "he";
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const activeCategory = params.get("category") || "all";
  const activeSize = params.get("size") || "";
  const sortOrder = params.get("sort") || "newest";

  useEffect(() => {
    getCategories().then(setCategories);
  }, []);

  const setParam = (key: string, value: string) => {
    const sp = new URLSearchParams(params.toString());
    if (value) sp.set(key, value);
    else sp.delete(key);
    router.push(`${pathname}?${sp.toString()}`);
  };

  const load = useCallback(async () => {
    setLoading(true);
    const cat = activeCategory === "all" ? undefined : activeCategory;
    const { products: fetched } = await getStorefrontProducts({
      category: cat,
      pageSize: 60,
    });
    setProducts(fetched);
    setLoading(false);
  }, [activeCategory]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const bySize = activeSize
      ? products.filter((p) => p.variants.some((v) => v.size === activeSize && v.quantity > 0))
      : products;

    const arr = [...bySize];
    if (sortOrder === "price_asc") {
      arr.sort(
        (a, b) =>
          Math.min(...a.variants.map((v) => v.salePrice ?? v.price)) -
          Math.min(...b.variants.map((v) => v.salePrice ?? v.price))
      );
    } else if (sortOrder === "price_desc") {
      arr.sort(
        (a, b) =>
          Math.min(...b.variants.map((v) => v.salePrice ?? v.price)) -
          Math.min(...a.variants.map((v) => v.salePrice ?? v.price))
      );
    }
    return arr;
  }, [activeSize, products, sortOrder]);

  const categoryOptions = [
    { key: "all", label: tCat("all") },
    ...categories.map((c) => ({
      key: c.id,
      label:
        locale === "en" && ["dresses", "tops", "pants", "suits"].includes(c.id)
          ? tCat(c.id as "dresses" | "tops" | "pants" | "suits")
          : c.label,
    })),
  ];

  return (
    <StorefrontLayout locale={locale}>
      <div className="max-w-6xl mx-auto px-4 md:px-6 pt-8 pb-12">
        {/* Hero banner header */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="eyebrow mb-1">
              GalaBoutique · {filtered.length} {locale === "he" ? "פריטים" : "Pieces"}
            </p>
            <h1 className="text-4xl md:text-5xl font-black tracking-tight leading-none" style={{ color: "var(--pale)" }}>
              {t("title").toUpperCase()}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/${locale}`}
              className="gala-key-circle px-4 h-9 rounded-full inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide"
            >
              <span>←</span>
              <span>{locale === "he" ? "תצוגת במה" : "3D Stage"}</span>
            </Link>
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className="gala-key-circle md:hidden px-3.5 h-9 rounded-full inline-flex items-center gap-1.5 text-xs font-extrabold uppercase"
            >
              {t("filters")}
            </button>
          </div>
        </div>

        {/* 12 Colourway Theme Strip */}
        <div className="gala-surface rounded-2xl p-3 pe-5 mb-6 flex items-center gap-2 overflow-x-auto scrollbar-hide">
          <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] px-2 flex-shrink-0" style={{ color: "var(--sub)" }}>
            {locale === "he" ? "פלטות צבע" : "Colourways"}
          </span>
          {GALA_COLLECTION.map((piece) => {
            const pal = THEMES[piece.theme];
            return (
              <button
                key={piece.slug}
                type="button"
                onClick={() => applyTheme(piece.theme)}
                title={`${piece.num} ${piece.colourway[locale]}`}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/85 hover:bg-white transition-transform hover:scale-105 flex-shrink-0"
                style={{ color: "var(--keyInk)" }}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-black/15"
                  style={{ background: pal.bgA }}
                />
                <span className="text-[11px] font-extrabold">{piece.colourway[locale]}</span>
              </button>
            );
          })}
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1 mb-5">
          {categoryOptions.map((cat) => {
            const active = activeCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setParam("category", cat.key === "all" ? "" : cat.key)}
                className="flex-shrink-0 px-5 py-2 rounded-full text-xs font-extrabold uppercase tracking-wider transition-transform hover:scale-105"
                style={
                  active
                    ? {
                        background: "var(--esp)",
                        color: "var(--gold)",
                        boxShadow: "0 3px 0 color-mix(in srgb, var(--tip) 60%, transparent)",
                      }
                    : {
                        background: "#ffffff",
                        color: "var(--keyInk)",
                        boxShadow: "0 3px 10px color-mix(in srgb, var(--sh) 14%, transparent)",
                      }
                }
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Size filters & sort */}
        <div className={`mb-7 flex-wrap gap-3 items-center ${showFilters ? "flex" : "hidden md:flex"}`}>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="eyebrow me-1">{t("size")}</span>
            {QUICK_SIZES.map((s) => {
              const active = activeSize === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setParam("size", active ? "" : s)}
                  className="min-w-[36px] h-8 px-2.5 text-xs font-extrabold rounded-full transition-transform hover:scale-105"
                  style={
                    active
                      ? { background: "var(--esp)", color: "var(--gold)" }
                      : { background: "color-mix(in srgb, #ffffff 82%, transparent)", color: "var(--keyInk)" }
                  }
                >
                  {s}
                </button>
              );
            })}
            {activeSize && (
              <button
                type="button"
                onClick={() => setParam("size", "")}
                className="text-xs font-extrabold underline underline-offset-2 ms-1"
                style={{ color: "var(--ink)" }}
              >
                {t("clearFilters")}
              </button>
            )}
          </div>

          <div className="ms-auto flex items-center gap-2">
            <span className="eyebrow">{tCommon("sortBy")}</span>
            <select
              value={sortOrder}
              onChange={(e) => setParam("sort", e.target.value)}
              className="text-xs font-bold rounded-full px-3.5 py-2 bg-white border-0 shadow-sm"
              style={{ color: "var(--keyInk)" }}
            >
              <option value="newest">{t("sortNewest")}</option>
              <option value="price_asc">{t("sortPriceLow")}</option>
              <option value="price_desc">{t("sortPriceHigh")}</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="gala-surface rounded-3xl flex flex-col items-center justify-center py-20 gap-3 text-center px-6">
            <p className="text-2xl font-black">{t("noProducts")}</p>
            <p className="text-sm" style={{ color: "var(--sub)" }}>
              {t("noProductsDesc")}
            </p>
            <button
              type="button"
              onClick={() => router.push(pathname)}
              className="gala-pill-esp px-5 py-2.5 rounded-full text-xs font-extrabold uppercase mt-2"
            >
              {t("clearFilters")}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </StorefrontLayout>
  );
}
