export type WeightVariant = {
  label: string;
  grams: number;
  price: number;
};

export const STANDARD_WEIGHT_GRAMS = [100, 200, 500, 1000];

/**
 * Parse a human-readable weight string such as "200 g", "100 gms", "1 kg", or "2.5kg" into grams.
 */
export function parseWeightToGrams(weightStr?: string | null): number | null {
  if (!weightStr) return null;
  const cleaned = String(weightStr).trim().toLowerCase();
  const match = cleaned.match(/(\d+(?:\.\d+)?)\s*(kg|kilograms?|g|gms|grams?)\b/);
  if (!match) return null;
  const val = parseFloat(match[1]);
  if (!Number.isFinite(val) || val <= 0) return null;
  const unit = match[2];
  return unit.startsWith("k") ? Math.round(val * 1000) : Math.round(val);
}

/**
 * Format grams cleanly as "100 g" or "1 kg" / "1.5 kg".
 */
export function formatWeightLabel(grams: number): string {
  if (!Number.isFinite(grams) || grams <= 0) return "100 g";
  if (grams >= 1000) {
    const kg = grams / 1000;
    const formatted = Number.isInteger(kg) ? String(kg) : kg.toFixed(2).replace(/\.?0+$/, "");
    return `${formatted} kg`;
  }
  return `${Math.round(grams)} g`;
}

/**
 * Build standard pack weight variants (100g, 200g, 500g, 1kg) scaled from a base price & base weight.
 */
export function buildWeightVariantsFromRate(
  pricePerKg: number,
  weightsGrams: number[] = STANDARD_WEIGHT_GRAMS
): WeightVariant[] {
  const safePerKg = Math.max(1, Number(pricePerKg) || 1000);
  return weightsGrams
    .filter((g) => Number.isFinite(g) && g > 0)
    .map((grams) => ({
      label: formatWeightLabel(grams),
      grams: Math.round(grams),
      price: Math.max(1, Math.round((safePerKg * grams) / 1000)),
    }));
}

export function buildWeightVariantsFromBase(
  basePrice: number,
  baseWeightStr?: string | null,
  weightsGrams: number[] = STANDARD_WEIGHT_GRAMS
): WeightVariant[] {
  const baseGrams = parseWeightToGrams(baseWeightStr) || 200;
  const perKg = (Math.max(1, Number(basePrice) || 100) / baseGrams) * 1000;
  const uniqueGrams = Array.from(new Set(weightsGrams)).sort((a, b) => a - b);
  return buildWeightVariantsFromRate(perKg, uniqueGrams);
}

/**
 * Derive rate per 1 kg and per 1 g from a list of weight variants (or base price/weight fallback).
 */
export function getUnitRates(
  variants?: WeightVariant[] | null,
  fallbackPrice = 0,
  fallbackWeightStr?: string | null
): { perKg: number; perGram: number } {
  if (variants && variants.length > 0) {
    // Prefer 1 kg tier if present, otherwise use lowest-weight tier to derive per-kg rate
    const oneKg = variants.find((v) => v.grams === 1000);
    const ref = oneKg || variants[0];
    if (ref && ref.grams > 0 && ref.price > 0) {
      const perGram = ref.price / ref.grams;
      return {
        perKg: Math.round(perGram * 1000),
        perGram,
      };
    }
  }
  const grams = parseWeightToGrams(fallbackWeightStr) || 1000;
  const perGram = fallbackPrice > 0 ? fallbackPrice / grams : 0;
  return {
    perKg: Math.round(perGram * 1000),
    perGram,
  };
}

/**
 * Canonical cart variant key for weight-priced items, e.g. "wt_200g" or "wt_1000g".
 */
export function weightVariantKey(grams: number): string {
  return `wt_${Math.round(grams)}g`;
}

/**
 * Format "wt_200g" / "wt_1000g" / "wt_500g" cleanly for Cart, Checkout, Orders, and Admin.
 */
export function formatWeightVariantKey(variant: string): string | null {
  const match = /^wt_(\d+)g$/i.exec(variant.trim());
  if (!match) return null;
  const grams = Number(match[1]);
  if (!Number.isFinite(grams) || grams <= 0) return null;
  return formatWeightLabel(grams);
}
