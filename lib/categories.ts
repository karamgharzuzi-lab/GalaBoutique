import { doc, getDoc, setDoc } from "firebase/firestore";
import { db, isFirebaseConfigured } from "./firebase";
import { DEFAULT_CATEGORIES, type CategoryItem } from "./types";

export async function getCategories(): Promise<CategoryItem[]> {
  if (!isFirebaseConfigured) return DEFAULT_CATEGORIES;
  try {
    const snap = await getDoc(doc(db, "config", "categories"));
    if (snap.exists()) {
      const data = snap.data() as { items?: CategoryItem[] };
      if (Array.isArray(data.items)) {
        return data.items;
      }
    }
  } catch {
    // Fall through to defaults if offline or error
  }
  return DEFAULT_CATEGORIES;
}

export async function saveCategories(items: CategoryItem[]): Promise<void> {
  if (!isFirebaseConfigured) return;
  await setDoc(doc(db, "config", "categories"), { items });
}

export function createCategoryId(label: string, existingIds: string[]): string {
  const trimmed = label.trim();
  // Create a clean URL-safe or unique slug; if Hebrew/non-ASCII, use the trimmed label or fallback
  const base = trimmed
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9\u0590-\u05ff_-]/g, "") || `topic-${Date.now()}`;
  let candidate = base;
  let counter = 2;
  while (existingIds.includes(candidate)) {
    candidate = `${base}-${counter}`;
    counter++;
  }
  return candidate;
}

export function getCategoryLabel(categories: CategoryItem[], id: string): string {
  const found = categories.find((c) => c.id === id);
  if (found) return found.label;
  const def = DEFAULT_CATEGORIES.find((c) => c.id === id);
  return def ? def.label : id;
}
