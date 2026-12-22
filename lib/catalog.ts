import { getProductById, getProducts } from "./products";
import { isFirebaseConfigured } from "./firebase";
import { LIVE_CATALOG_PRODUCTS } from "./live-catalog";
import type { Product } from "./types";

/**
 * Storefront catalog helper:
 * Fetches live Firestore products when Firebase is configured & populated,
 * and falls back to the 52-item real GalaBoutique catalog snapshot synced from gala-boutique.vercel.app.
 */
export async function getStorefrontProducts(opts: {
  category?: string;
  pageSize?: number;
} = {}): Promise<{ products: Product[]; source: "firestore" | "snapshot" }> {
  if (isFirebaseConfigured) {
    try {
      const res = await getProducts({
        category: opts.category,
        pageSize: opts.pageSize ?? 60,
      });
      if (res.products.length > 0) {
        return { products: res.products, source: "firestore" };
      }
    } catch {
      // Fall through to live catalog snapshot
    }
  }

  let items = LIVE_CATALOG_PRODUCTS.filter((p) => p.images.length > 0);
  if (opts.category && opts.category !== "all") {
    items = items.filter((p) => p.category === opts.category);
  }
  return { products: items, source: "snapshot" };
}

export async function getStorefrontProductById(id: string): Promise<Product | null> {
  if (isFirebaseConfigured) {
    try {
      const remote = await getProductById(id);
      if (remote) return remote;
    } catch {
      // Fall through to local snapshot
    }
  }
  return LIVE_CATALOG_PRODUCTS.find((p) => p.id === id) ?? null;
}
