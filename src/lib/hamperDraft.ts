import { useState, useEffect, useCallback } from "react";

const HAMPER_DRAFT_KEY = "fomo_custom_hamper_draft_v1";
const HAMPER_DRAFT_EVENT = "fomo_hamper_draft_updated";

export type HamperDraft = Record<string, number>;

export function getHamperDraft(): HamperDraft {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(HAMPER_DRAFT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const clean: HamperDraft = {};
      for (const [k, v] of Object.entries(parsed)) {
        const num = Number(v);
        if (k && Number.isFinite(num) && num > 0) {
          clean[k] = Math.floor(num);
        }
      }
      return clean;
    }
  } catch (e) {
    console.warn("Failed to parse hamper draft:", e);
  }
  return {};
}

function saveHamperDraft(draft: HamperDraft) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(HAMPER_DRAFT_KEY, JSON.stringify(draft));
    window.dispatchEvent(new CustomEvent(HAMPER_DRAFT_EVENT));
  } catch (e) {
    console.warn("Failed to save hamper draft:", e);
  }
}

export function addProductToHamperDraft(slug: string, delta = 1): HamperDraft {
  const current = getHamperDraft();
  const nextQty = Math.max(0, (current[slug] || 0) + delta);
  const next = { ...current };
  if (nextQty <= 0) {
    delete next[slug];
  } else {
    next[slug] = nextQty;
  }
  saveHamperDraft(next);
  return next;
}

export function setHamperDraftQty(slug: string, qty: number): HamperDraft {
  const current = getHamperDraft();
  const next = { ...current };
  const cleanQty = Math.max(0, Math.floor(qty));
  if (cleanQty <= 0) {
    delete next[slug];
  } else {
    next[slug] = cleanQty;
  }
  saveHamperDraft(next);
  return next;
}

export function clearHamperDraft(): HamperDraft {
  saveHamperDraft({});
  return {};
}

export function useHamperDraft() {
  const [draft, setDraft] = useState<HamperDraft>(() => getHamperDraft());

  useEffect(() => {
    const handler = () => setDraft(getHamperDraft());
    window.addEventListener(HAMPER_DRAFT_EVENT, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(HAMPER_DRAFT_EVENT, handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  const addItem = useCallback((slug: string, delta = 1) => {
    setDraft(addProductToHamperDraft(slug, delta));
  }, []);

  const setItemQty = useCallback((slug: string, qty: number) => {
    setDraft(setHamperDraftQty(slug, qty));
  }, []);

  const clear = useCallback(() => {
    setDraft(clearHamperDraft());
  }, []);

  const totalItems = Object.values(draft).reduce((sum, q) => sum + q, 0);

  return {
    draft,
    totalItems,
    addItem,
    setItemQty,
    clear,
  };
}
