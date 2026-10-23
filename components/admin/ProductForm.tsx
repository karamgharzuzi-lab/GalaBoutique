"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { ref as storageRef, uploadBytesResumable, getDownloadURL, deleteObject } from "firebase/storage";
import { getStorageInstance } from "@/lib/firebase";
import { createProduct, updateProduct } from "@/lib/products";
import { getCategories, saveCategories, createCategoryId, getCategoryLabel } from "@/lib/categories";
import { useToast } from "@/components/ui/Toast";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { Product, ProductVariant, CategoryItem } from "@/lib/types";
import { SIZES, LETTER_SIZES, NUMBER_SIZES, DEFAULT_CATEGORIES } from "@/lib/types";
import { z } from "zod";

interface ColorDef { name: string; hex: string }

const variantSchema = z.object({
  size: z.string(),
  color: z.string().min(1, "שם הצבע הוא שדה חובה"),
  colorHex: z.string().regex(/^#[0-9A-F]{6}$/i, "קוד צבע לא תקין"),
  quantity: z.number().int().min(0, "הכמות חייבת להיות מספר שלם וחיובי"),
  price: z.number().positive("המחיר חייב להיות גדול מ-0"),
  salePrice: z.number().positive("מחיר המבצע חייב להיות גדול מ-0").optional(),
});

const productFormSchema = z.object({
  name: z.object({
    en: z.string().trim().min(1, "שם המוצר באנגלית הוא שדה חובה"),
    he: z.string().trim().min(1, "שם המוצר בעברית הוא שדה חובה"),
  }),
  description: z.object({
    en: z.string(),
    he: z.string(),
  }),
  category: z.string().min(1, "קטגוריה היא שדה חובה"),
  sizeType: z.enum(["letters", "numbers"]),
  images: z.array(z.string().url("כתובת תמונה לא תקינה")).min(1, "יש להעלות לפחות תמונה אחת"),
  variants: z.array(variantSchema).min(1, "יש להגדיר לפחות וריאנט אחד עם מחיר תקין"),
  isBestSeller: z.boolean(),
  isSpecialOffer: z.boolean(),
});

// Lookup table: hex → Hebrew label (approximate matching via RGB distance)
const COLOR_NAME_MAP: Array<{ hex: string; he: string; en: string }> = [
  { hex: "#0000FF", he: "כחול",      en: "Blue"       },
  { hex: "#1B2A4A", he: "כחול כהה",  en: "Navy"       },
  { hex: "#008000", he: "ירוק",      en: "Green"      },
  { hex: "#006400", he: "ירוק כהה",  en: "Dark Green" },
  { hex: "#FF0000", he: "אדום",      en: "Red"        },
  { hex: "#FFFFFF", he: "לבן",       en: "White"      },
  { hex: "#F5F5F5", he: "לבן",       en: "White"      },
  { hex: "#FFFF00", he: "צהוב",      en: "Yellow"     },
  { hex: "#000000", he: "שחור",      en: "Black"      },
  { hex: "#1A1A1A", he: "שחור",      en: "Black"      },
  { hex: "#FFC0CB", he: "ורוד",      en: "Pink"       },
  { hex: "#FF69B4", he: "ורוד",      en: "Pink"       },
  { hex: "#800080", he: "סגול",      en: "Purple"     },
  { hex: "#C9A84C", he: "זהב",       en: "Gold"       },
  { hex: "#5C2E00", he: "חום",       en: "Brown"      },
  { hex: "#D4B896", he: "בז׳",       en: "Beige"      },
  { hex: "#808080", he: "אפור",      en: "Gray"       },
  { hex: "#FFA500", he: "כתום",      en: "Orange"     },
];

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function hexToColorName(hex: string): string {
  const [r1, g1, b1] = hexToRgb(hex);
  let best = COLOR_NAME_MAP[0];
  let bestDist = Infinity;
  for (const entry of COLOR_NAME_MAP) {
    const [r2, g2, b2] = hexToRgb(entry.hex);
    const dist = (r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2;
    if (dist < bestDist) { bestDist = dist; best = entry; }
  }
  // Only substitute if the match is close enough (threshold ~60² per channel avg)
  return bestDist < 10800 ? best.he : hex.toUpperCase();
}

interface ProductFormProps {
  initial?: Product;
}

const DEFAULT_COLORS: ColorDef[] = [
  { name: "Black",  hex: "#1A1A1A" },
  { name: "White",  hex: "#F5F5F5" },
  { name: "Brown",  hex: "#5C2E00" },
  { name: "Beige",  hex: "#D4B896" },
  { name: "Navy",   hex: "#1B2A4A" },
];

type VariantKey = `${string}__${string}`;

/** Thrown when the browser can't decode/convert a picked file (e.g. HEIC on Android/Chrome). */
class UnsupportedImageError extends Error {
  constructor() {
    super("unsupported-image");
    this.name = "UnsupportedImageError";
  }
}

/* ─────────────────────────────────────── */

function Section({
  title,
  subtitle,
  open,
  onToggle,
  children,
}: {
  title: string;
  subtitle?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="bg-white border border-brand-cream-dark rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full px-5 py-4 flex items-center justify-between gap-3 hover:bg-brand-cream/30 transition-colors text-start"
      >
        <div>
          <p className="eyebrow mb-0.5">חלק</p>
          <h2 className="h-display text-lg text-brand-brown leading-tight">{title}</h2>
          {subtitle && <p className="text-xs text-brand-brown/50 mt-0.5">{subtitle}</p>}
        </div>
        <svg
          width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
          className={cn("text-brand-brown/50 transition-transform flex-shrink-0", open && "rotate-180")}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open && (
        <div className="border-t border-brand-cream-dark p-5">
          {children}
        </div>
      )}
    </div>
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <label className="block text-[11px] font-semibold tracking-wide uppercase text-brand-brown/70 mb-1.5">
      {children}
    </label>
  );
}

const inputBase = "w-full border border-brand-cream-dark rounded-md px-3 py-2.5 text-sm text-brand-brown bg-brand-cream focus:outline-none focus:ring-1 focus:ring-brand-gold focus:border-brand-gold";

/* ─────────────────────────────────────── */

export default function ProductForm({ initial }: ProductFormProps) {
  const locale = useLocale();
  const router = useRouter();
  const { toast } = useToast();

  // Section open state
  const [openSection, setOpenSection] = useState<"basics" | "media" | "variants">("basics");

  // Basic fields (single value written to both .en and .he)
  const [name, setName] = useState(initial?.name.he || initial?.name.en || "");
  const [desc, setDesc] = useState(initial?.description.he || initial?.description.en || "");
  const [category, setCategory] = useState<Product["category"]>(initial?.category ?? DEFAULT_CATEGORIES[0].id);
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [savingNewCategory, setSavingNewCategory] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(initial?.isBestSeller ?? false);
  const [isSpecialOffer, setIsSpecialOffer] = useState(initial?.isSpecialOffer ?? false);

  useEffect(() => {
    getCategories().then((cats) => {
      // If editing a product whose category was previously removed, still include it in the list so it's selectable
      if (initial?.category && !cats.some((c) => c.id === initial.category)) {
        setCategories([...cats, { id: initial.category, label: getCategoryLabel(cats, initial.category) }]);
      } else {
        setCategories(cats);
        if (!initial?.category && cats.length > 0 && !cats.some((c) => c.id === category)) {
          setCategory(cats[0].id);
        }
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleAddInlineCategory() {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const existing = categories.find((c) => c.label.trim().toLowerCase() === trimmed.toLowerCase());
    if (existing) {
      setCategory(existing.id);
      setNewCategoryName("");
      setAddingCategory(false);
      return;
    }
    setSavingNewCategory(true);
    try {
      const id = createCategoryId(trimmed, categories.map((c) => c.id));
      const next = [...categories, { id, label: trimmed }];
      await saveCategories(next);
      setCategories(next);
      setCategory(id);
      setNewCategoryName("");
      setAddingCategory(false);
      toast("הקטגוריה נוספה");
    } catch {
      toast("שמירת הקטגוריה נכשלה", "error");
    }
    setSavingNewCategory(false);
  }

  // Images
  const [images, setImages] = useState<string[]>(() => (initial?.images ?? []).filter(Boolean));
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  // Images uploaded during this edit session (not yet saved to the product)
  const sessionUploads = useRef<Set<string>>(new Set());
  // Saved images the admin removed — deleted from Storage only after a successful save
  const pendingDeletes = useRef<Set<string>>(new Set());

  // Colors
  const [colors, setColors] = useState<ColorDef[]>(() => {
    if (initial?.variants.length) {
      const uniq = Array.from(
        new Map(initial.variants.map((v) => [v.color, v.colorHex])).entries()
      ).map(([name, hex]) => ({ name, hex }));
      return uniq.length ? uniq : DEFAULT_COLORS.slice(0, 1);
    }
    return DEFAULT_COLORS.slice(0, 1);
  });
  const [newColorName, setNewColorName] = useState("");
  const [newColorHex, setNewColorHex] = useState("#C9A84C");

  // Variants: keyed by "size__color"
  const [variants, setVariants] = useState<Map<VariantKey, { qty: string; price: string; salePrice: string }>>(() => {
    const m = new Map<VariantKey, { qty: string; price: string; salePrice: string }>();
    if (initial) {
      initial.variants.forEach((v) => {
        m.set(`${v.size}__${v.color}`, {
          qty: String(v.quantity),
          price: String(v.price),
          salePrice: v.salePrice ? String(v.salePrice) : "",
        });
      });
    }
    return m;
  });

  const [sizeType, setSizeType] = useState<"letters" | "numbers">(initial?.sizeType ?? "letters");

  const [saving, setSaving] = useState(false);

  function getVariant(size: string, color: string) {
    return variants.get(`${size}__${color}` as VariantKey) ?? { qty: "", price: "", salePrice: "" };
  }

  function setVariantField(size: string, color: string, field: "qty" | "price" | "salePrice", value: string) {
    const key: VariantKey = `${size}__${color}`;
    setVariants((m) => {
      const next = new Map(m);
      const existing = next.get(key) ?? { qty: "", price: "", salePrice: "" };
      next.set(key, { ...existing, [field]: value });
      return next;
    });
  }

  async function compressImage(file: File): Promise<Blob> {
    // Always settles: rejects if the browser can't decode the file (e.g. HEIC on Chrome/Android),
    // if the canvas fails, or if decoding takes too long — instead of hanging forever.
    return new Promise((resolve, reject) => {
      let settled = false;
      const objectUrl = URL.createObjectURL(file);
      const finish = (fn: () => void) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        URL.revokeObjectURL(objectUrl);
        fn();
      };
      const timer = setTimeout(() => finish(() => reject(new Error("timeout"))), 30000);
      const img = document.createElement("img");
      img.onload = () => {
        try {
          const MAX_DIM = 1400;
          const ratio = Math.min(1, MAX_DIM / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * ratio);
          canvas.height = Math.round(img.height * ratio);
          const ctx = canvas.getContext("2d");
          if (!ctx || !canvas.width || !canvas.height) {
            finish(() => reject(new UnsupportedImageError()));
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => {
            if (blob && blob.size > 0) finish(() => resolve(blob));
            else finish(() => reject(new UnsupportedImageError()));
          }, "image/jpeg", 0.82);
        } catch {
          finish(() => reject(new UnsupportedImageError()));
        }
      };
      img.onerror = () => finish(() => reject(new UnsupportedImageError()));
      img.src = objectUrl;
    });
  }

  async function handleImageUpload(fileList: FileList | File[] | null) {
    const files = fileList ? Array.from(fileList) : [];
    if (!files.length) return;
    setUploading(true);
    let unsupported = 0;
    let failed = 0;
    try {
      const storage = await getStorageInstance();
      const results = await Promise.allSettled(
        files.map(async (file) => {
          const blob = await compressImage(file);
          const path = `products/${Date.now()}_${Math.random().toString(36).slice(2)}.jpg`;
          // UploadTask is awaitable: resolves on success, rejects on any error
          const snap = await uploadBytesResumable(storageRef(storage, path), blob, { contentType: "image/jpeg" });
          return getDownloadURL(snap.ref);
        })
      );
      const urls: string[] = [];
      results.forEach((r) => {
        if (r.status === "fulfilled" && r.value) urls.push(r.value);
        else if (r.status === "rejected" && r.reason instanceof UnsupportedImageError) unsupported++;
        else failed++;
      });
      urls.forEach((u) => sessionUploads.current.add(u));
      if (urls.length) setImages((prev) => [...prev, ...urls]);
    } catch {
      failed = files.length;
    }
    setUploading(false);
    if (unsupported) toast(`${unsupported} תמונות בפורמט לא נתמך (למשל HEIC). יש לבחור JPG או PNG`, "error");
    if (failed) toast(`העלאת ${failed} תמונות נכשלה, נסה שוב`, "error");
  }

  async function deleteFromStorage(url: string) {
    try {
      await deleteObject(storageRef(await getStorageInstance(), url));
    } catch {}
  }

  function removeImage(url: string) {
    setImages((prev) => prev.filter((u) => u !== url));
    if (sessionUploads.current.has(url)) {
      // Uploaded in this session and never saved — safe to delete right away
      sessionUploads.current.delete(url);
      deleteFromStorage(url);
    } else {
      // Belongs to the saved product — delete only after the change is saved,
      // otherwise "Cancel" would leave the product pointing at a deleted file.
      pendingDeletes.current.add(url);
    }
  }

  function moveImageLeft(idx: number) {
    if (idx === 0) return;
    setImages((prev) => {
      const next = [...prev];
      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
      return next;
    });
  }

  function addColor() {
    const name = newColorName.trim() || hexToColorName(newColorHex);
    if (colors.find((c) => c.name.toLowerCase() === name.toLowerCase())) return;
    setColors((prev) => [...prev, { name, hex: newColorHex }]);
    setNewColorName("");
    setNewColorHex("#C9A84C");
  }

  function removeColor(name: string) {
    setColors((prev) => prev.filter((c) => c.name !== name));
    setVariants((m) => {
      const next = new Map(m);
      SIZES.forEach((s) => next.delete(`${s}__${name}` as VariantKey));
      return next;
    });
  }

  const activeSizes = sizeType === "numbers" ? NUMBER_SIZES : LETTER_SIZES;

  async function handleSave() {
    if (uploading) {
      toast("נא להמתין לסיום העלאת התמונות", "error");
      setOpenSection("media");
      return;
    }
    if (!name.trim()) {
      toast("שם המוצר הוא שדה חובה", "error");
      setOpenSection("basics");
      return;
    }
    setSaving(true);

    // Validate that if quantity or salePrice is entered, price is also entered.
    for (const size of activeSizes) {
      for (const color of colors) {
        const v = getVariant(size, color.name);
        if ((v.qty || v.salePrice) && !v.price) {
          toast(`נא להזין מחיר עבור מידה ${size} וצבע ${color.name}`, "error");
          setOpenSection("variants");
          setSaving(false);
          return;
        }
        if (v.price && v.salePrice && parseFloat(v.salePrice) >= parseFloat(v.price)) {
          toast(`מחיר המבצע עבור מידה ${size} וצבע ${color.name} חייב להיות נמוך מהמחיר המקורי`, "error");
          setOpenSection("variants");
          setSaving(false);
          return;
        }
      }
    }

    const builtVariants: ProductVariant[] = [];
    activeSizes.forEach((size) => {
      colors.forEach((color) => {
        const v = getVariant(size, color.name);
        const price = parseFloat(v.price);
        if (!v.price || isNaN(price)) return;
        builtVariants.push({
          size,
          color: color.name,
          colorHex: color.hex,
          quantity: parseInt(v.qty) || 0,
          price,
          ...(v.salePrice ? { salePrice: parseFloat(v.salePrice) } : {}),
        });
      });
    });

    const data = {
      name: { en: name, he: name },
      description: { en: desc, he: desc },
      category,
      sizeType,
      images,
      variants: builtVariants,
      isBestSeller,
      isSpecialOffer,
    };

    // Explicit Schema Validation using Zod
    const validationResult = productFormSchema.safeParse(data);
    if (!validationResult.success) {
      const firstIssue = validationResult.error.issues[0];
      const errorMsg = firstIssue?.message || "נתוני הטופס אינם תקינים";
      toast(errorMsg, "error");
      
      const path = firstIssue?.path;
      if (path?.includes("variants")) {
        setOpenSection("variants");
      } else if (path?.includes("images")) {
        setOpenSection("media");
      } else {
        setOpenSection("basics");
      }
      setSaving(false);
      return;
    }

    try {
      if (initial) {
        await updateProduct(initial.id, data);
        toast("המוצר נשמר");
      } else {
        await createProduct(data);
        toast("המוצר נוצר");
      }
      // Saved successfully — now it's safe to remove files the admin deleted
      pendingDeletes.current.forEach((url) => { deleteFromStorage(url); });
      pendingDeletes.current.clear();
      sessionUploads.current.clear();
      router.refresh();
      router.push(`/${locale}/admin/products`);
    } catch {
      toast("שמירת המוצר נכשלה", "error");
    }
    setSaving(false);
  }

  function handleCancel() {
    // Clean up files uploaded in this session that were never saved to the product
    sessionUploads.current.forEach((url) => { deleteFromStorage(url); });
    sessionUploads.current.clear();
    pendingDeletes.current.clear();
    router.push(`/${locale}/admin/products`);
  }

  const variantCount = Array.from(variants.values()).filter((v) => v.price && parseFloat(v.price) > 0).length;

  return (
    <div className="space-y-3">
      {/* Section 1: Basics */}
      <Section
        title="פרטי מוצר"
        subtitle={`${name || "ללא שם"} · ${getCategoryLabel(categories, category)}`}
        open={openSection === "basics"}
        onToggle={() => setOpenSection(openSection === "basics" ? "media" : "basics")}
      >
        <div className="flex flex-col gap-4 mb-4">
          <div>
            <FieldLabel>שם המוצר</FieldLabel>
            <input value={name} onChange={(e) => setName(e.target.value)} dir="rtl" className={inputBase} />
          </div>
          <div>
            <FieldLabel>תיאור</FieldLabel>
            <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} dir="rtl" className={cn(inputBase, "resize-none")} />
          </div>
        </div>

        <div className="hairline mb-4" />

        <div className="flex flex-wrap items-center gap-5">
          <div>
            <FieldLabel>קטגוריה</FieldLabel>
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="border border-brand-cream-dark rounded-md px-3 py-2.5 text-sm bg-brand-cream text-brand-brown"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
              {!addingCategory ? (
                <button
                  type="button"
                  onClick={() => setAddingCategory(true)}
                  className="px-3 py-2.5 text-xs font-semibold text-brand-brown border border-dashed border-brand-cream-dark rounded-md hover:border-brand-gold hover:bg-brand-cream/40 transition-colors"
                >
                  + קטגוריה חדשה
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    placeholder="שם הקטגוריה..."
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddInlineCategory();
                      } else if (e.key === "Escape") {
                        setAddingCategory(false);
                        setNewCategoryName("");
                      }
                    }}
                    dir="rtl"
                    autoFocus
                    className="border border-brand-gold rounded-md px-2.5 py-2 text-sm text-brand-brown bg-brand-cream w-36 focus:outline-none"
                  />
                  <Button
                    size="sm"
                    loading={savingNewCategory}
                    disabled={!newCategoryName.trim()}
                    onClick={handleAddInlineCategory}
                  >
                    הוסף
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setAddingCategory(false);
                      setNewCategoryName("");
                    }}
                  >
                    ביטול
                  </Button>
                </div>
              )}
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer mt-5">
            <input type="checkbox" checked={isBestSeller} onChange={(e) => setIsBestSeller(e.target.checked)} className="rounded accent-brand-gold" />
            <span className="text-sm text-brand-brown">נמכר ביותר</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer mt-5">
            <input type="checkbox" checked={isSpecialOffer} onChange={(e) => setIsSpecialOffer(e.target.checked)} className="rounded accent-brand-gold" />
            <span className="text-sm text-brand-brown">מבצע מיוחד</span>
          </label>
        </div>
      </Section>

      {/* Section 2: Media */}
      <Section
        title="תמונות"
        subtitle={`${images.length} תמונ${images.length === 1 ? "ה" : "ות"}`}
        open={openSection === "media"}
        onToggle={() => setOpenSection(openSection === "media" ? "variants" : "media")}
      >
        <div
          onClick={() => !uploading && fileRef.current?.click()}
          onDrop={(e) => { e.preventDefault(); if (!uploading) handleImageUpload(e.dataTransfer.files); }}
          onDragOver={(e) => e.preventDefault()}
          className={cn(
            "border border-dashed border-brand-cream-dark rounded-md p-8 text-center transition-colors",
            uploading ? "opacity-60 cursor-wait" : "cursor-pointer hover:border-brand-gold/50 hover:bg-brand-cream/30"
          )}
        >
          <p className="text-sm text-brand-brown/70">גרור תמונות לכאן, או לחץ לבחירה</p>
          <p className="text-xs text-brand-brown/40 mt-1">התמונה הראשונה היא הראשית · JPG / PNG / WEBP</p>
        </div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/*" multiple className="hidden"
          onChange={(e) => {
            // Copy the files, then clear the input so picking the same file again still triggers onChange
            const picked = e.target.files ? Array.from(e.target.files) : [];
            e.target.value = "";
            handleImageUpload(picked);
          }}
        />
        {uploading && <p className="text-xs text-brand-brown/60 animate-pulse mt-2">מעלה תמונות... נא לא לצאת מהדף</p>}
        {images.length > 0 && (
          <div className="flex gap-3 flex-wrap mt-4">
            {images.map((url, i) => (
              <div key={url} className="relative group">
                <Image src={url} alt="" width={88} height={88}
                  className={cn("rounded-md object-cover w-[88px] h-[88px] bg-brand-cream-dark/30", i === 0 && "ring-2 ring-brand-gold")}
                />
                {i > 0 && (
                  <button type="button" onClick={() => moveImageLeft(i)}
                    className="absolute top-0 left-0 bg-brand-gold text-brand-brown w-6 h-6 rounded-br-md text-[11px] font-bold md:opacity-0 md:group-hover:opacity-100 transition-opacity"
                    aria-label="הזז קדימה"
                  >→</button>
                )}
                <button type="button" onClick={() => removeImage(url)}
                  className="absolute top-0 right-0 bg-red-500 text-white w-6 h-6 rounded-bl-md text-[11px] font-bold md:opacity-0 md:group-hover:opacity-100 transition-opacity"
                  aria-label="הסר"
                >×</button>
                {i === 0 && <span className="absolute bottom-0 left-0 right-0 text-[8px] text-center bg-brand-gold/95 text-brand-brown rounded-b-md py-0.5 font-bold tracking-luxe uppercase">ראשית</span>}
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Section 3: Variants */}
      <Section
        title="וריאנטים ומחירים"
        subtitle={`${colors.length} צבע${colors.length === 1 ? "" : "ים"} · ${variantCount} וריאנט${variantCount === 1 ? "" : "ים"} עם מחיר`}
        open={openSection === "variants"}
        onToggle={() => setOpenSection(openSection === "variants" ? "basics" : "variants")}
      >
        {/* Colors row */}
        <div className="mb-4">
          <FieldLabel>צבעים</FieldLabel>
          <div className="flex flex-wrap gap-2 mb-3">
            {colors.map((c) => (
              <div key={c.name} className="flex items-center gap-1.5 bg-brand-cream rounded-md px-3 py-1.5 border border-brand-cream-dark">
                <span className="w-3.5 h-3.5 rounded-full ring-1 ring-brand-brown/15" style={{ backgroundColor: c.hex }} />
                <span className="text-sm text-brand-brown">{c.name}</span>
                <button onClick={() => removeColor(c.name)} className="text-brand-brown/40 hover:text-red-500 text-base ms-1 leading-none" aria-label="Remove color">×</button>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <input
              type="text" placeholder="שם הצבע (אופציונלי)" value={newColorName}
              onChange={(e) => setNewColorName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addColor())}
              className="border border-brand-cream-dark rounded-md px-3 py-2 text-sm text-brand-brown bg-brand-cream w-44 focus:outline-none focus:ring-1 focus:ring-brand-gold focus:border-brand-gold"
            />
            <input type="color" value={newColorHex} onChange={(e) => {
              setNewColorHex(e.target.value);
              if (!newColorName.trim()) setNewColorName(hexToColorName(e.target.value));
            }}
              className="w-10 h-10 border border-brand-cream-dark rounded-md cursor-pointer"
              aria-label="Pick color"
            />
            <Button variant="outline" size="sm" onClick={addColor}>הוסף צבע</Button>
          </div>
        </div>

        <div className="hairline mb-4" />

        {/* Size type toggle */}
        <div className="mb-4">
          <FieldLabel>סוג מידות</FieldLabel>
          <div className="inline-flex rounded-lg border border-brand-cream-dark overflow-hidden">
            <button
              type="button"
              onClick={() => setSizeType("letters")}
              className={cn(
                "px-4 py-2 text-sm font-medium transition-colors",
                sizeType === "letters"
                  ? "bg-brand-brown text-brand-cream"
                  : "bg-brand-cream text-brand-brown hover:bg-brand-cream-dark"
              )}
            >
              אותיות (XS–XXXL)
            </button>
            <button
              type="button"
              onClick={() => setSizeType("numbers")}
              className={cn(
                "px-4 py-2 text-sm font-medium transition-colors border-s border-brand-cream-dark",
                sizeType === "numbers"
                  ? "bg-brand-brown text-brand-cream"
                  : "bg-brand-cream text-brand-brown hover:bg-brand-cream-dark"
              )}
            >
              מספרים (34–54)
            </button>
          </div>
        </div>

        <div className="hairline mb-4" />

        {/* Variants table */}
        <FieldLabel>וריאנטים — מידה × צבע</FieldLabel>
        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-brand-cream-dark">
                <th className="text-start py-2 pr-3 eyebrow w-14">מידה</th>
                {colors.map((c) => (
                  <th key={c.name} className="text-center py-2 px-2 eyebrow min-w-[140px]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full ring-1 ring-brand-brown/15" style={{ backgroundColor: c.hex }} />
                      <span className="normal-case tracking-normal">{c.name}</span>
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activeSizes.map((size) => (
                <tr key={size} className="border-b border-brand-cream last:border-0">
                  <td className="py-2 pr-3 font-bold text-brand-brown text-sm">{size}</td>
                  {colors.map((color) => {
                    const v = getVariant(size, color.name);
                    const qtyNum = parseInt(v.qty) || 0;
                    return (
                      <td key={`${size}__${color.name}`} className={cn(
                        "py-2 px-2",
                        qtyNum === 0 && v.price ? "bg-red-50/50" : ""
                      )}>
                        <div className="flex flex-col gap-1">
                          <div className="flex gap-1">
                            <input
                              key={`${size}__${color.name}__qty`}
                              type="number" min="0" placeholder="Qty"
                              value={v.qty}
                              onChange={(e) => setVariantField(size, color.name, "qty", e.target.value)}
                              className="w-14 border border-brand-cream-dark rounded-md px-1.5 py-1 text-xs text-brand-brown bg-brand-cream focus:outline-none focus:ring-1 focus:ring-brand-gold"
                            />
                            <input
                              key={`${size}__${color.name}__price`}
                              type="number" min="0" placeholder="₪"
                              value={v.price}
                              onChange={(e) => setVariantField(size, color.name, "price", e.target.value)}
                              className="w-16 border border-brand-cream-dark rounded-md px-1.5 py-1 text-xs text-brand-brown bg-brand-cream focus:outline-none focus:ring-1 focus:ring-brand-gold"
                            />
                          </div>
                          <input
                            key={`${size}__${color.name}__salePrice`}
                            type="number" min="0" placeholder="₪ Sale (opt)"
                            value={v.salePrice}
                            onChange={(e) => setVariantField(size, color.name, "salePrice", e.target.value)}
                            className="w-full border border-brand-cream-dark rounded-md px-1.5 py-1 text-xs text-brand-gold bg-brand-cream focus:outline-none focus:ring-1 focus:ring-brand-gold"
                          />
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* Save bar — sticky */}
      <div className="sticky bottom-16 md:bottom-0 z-20 bg-brand-cream/95 backdrop-blur-md py-4 -mx-5 px-5 border-t border-brand-cream-dark flex justify-end gap-3">
        <Button variant="outline" onClick={handleCancel}>
          ביטול
        </Button>
        <Button loading={saving} disabled={uploading} onClick={handleSave}>
          {uploading ? "ממתין להעלאה..." : saving ? "שומר..." : initial ? "שמור שינויים" : "צור מוצר"}
        </Button>
      </div>
    </div>
  );
}
