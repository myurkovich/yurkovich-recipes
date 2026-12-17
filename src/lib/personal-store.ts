"use client";

const FAVORITES_KEY = "simmer_favorites_v1";
const LIST_CODE_KEY = "simmer_grocery_code_v1";
const LIST_IS_SHARED_KEY = "simmer_grocery_shared_v1";

// ============================================================
// PERSONAL PER-DEVICE FAVORITES
// ============================================================

export function getPersonalFavoriteIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

export function isPersonalFavorite(recipeId: string): boolean {
  return getPersonalFavoriteIds().has(recipeId);
}

export function togglePersonalFavorite(recipeId: string): boolean {
  const set = getPersonalFavoriteIds();
  let nextState: boolean;
  if (set.has(recipeId)) {
    set.delete(recipeId);
    nextState = false;
  } else {
    set.add(recipeId);
    nextState = true;
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(set)));
    } catch {
      // ignore storage errors
    }
  }
  return nextState;
}

// ============================================================
// GROCERY LIST CODE (PRIVATE BY DEFAULT, OPTIONAL HOUSEHOLD SYNC)
// ============================================================

export function normalizeListCode(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

function generatePrivateCode(): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `solo-${suffix}`;
}

export function getGroceryListInfo(): { code: string; isCustomShared: boolean } {
  if (typeof window === "undefined") {
    return { code: "default", isCustomShared: false };
  }
  try {
    let code = window.localStorage.getItem(LIST_CODE_KEY);
    let isShared = window.localStorage.getItem(LIST_IS_SHARED_KEY) === "true";
    if (!code) {
      code = generatePrivateCode();
      isShared = false;
      window.localStorage.setItem(LIST_CODE_KEY, code);
      window.localStorage.setItem(LIST_IS_SHARED_KEY, "false");
    }
    return { code, isCustomShared: isShared };
  } catch {
    return { code: "default", isCustomShared: false };
  }
}

export function getActiveGroceryListCode(): string {
  return getGroceryListInfo().code;
}

export function setSharedGroceryListCode(rawCode: string): string {
  const cleaned = normalizeListCode(rawCode);
  if (!cleaned) throw new Error("Please enter a valid code (letters or numbers).");
  if (typeof window !== "undefined") {
    window.localStorage.setItem(LIST_CODE_KEY, cleaned);
    window.localStorage.setItem(LIST_IS_SHARED_KEY, "true");
  }
  return cleaned;
}

export function resetToPrivateGroceryList(): string {
  const fresh = generatePrivateCode();
  if (typeof window !== "undefined") {
    window.localStorage.setItem(LIST_CODE_KEY, fresh);
    window.localStorage.setItem(LIST_IS_SHARED_KEY, "false");
  }
  return fresh;
}
