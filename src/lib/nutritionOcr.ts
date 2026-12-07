import type { ProductNutritionFact } from "@/lib/products";

export type OcrScanResult = {
  facts: ProductNutritionFact[];
  rawText: string;
  source: "gemini" | "ocr";
};

type NutrientPattern = {
  canonical: string;
  patterns: RegExp[];
  defaultUnit: string;
  order: number;
};

const NUTRIENT_PATTERNS: NutrientPattern[] = [
  {
    canonical: "Energy",
    patterns: [/\benergy(?:\s+value)?\b/i, /\bcalorific\s+value\b/i, /\bcalories\b/i],
    defaultUnit: "Kcal",
    order: 1,
  },
  {
    canonical: "Protein",
    patterns: [/\bproteins?\b/i],
    defaultUnit: "g",
    order: 2,
  },
  {
    canonical: "Carbohydrates",
    patterns: [/\btotal\s+carbohydrates?\b/i, /\bcarbohydrates?\b/i, /\bcarbs\b/i],
    defaultUnit: "g",
    order: 3,
  },
  {
    canonical: "Total Sugars",
    patterns: [/\btotal\s+sugars?\b/i, /\bof\s+which\s+sugars?\b/i, /\bsugars?\b/i],
    defaultUnit: "g",
    order: 4,
  },
  {
    canonical: "Added Sugars",
    patterns: [/\badded\s+sugars?\b/i],
    defaultUnit: "g",
    order: 5,
  },
  {
    canonical: "Dietary Fiber",
    patterns: [/\bdietary\s+fib(?:er|re)s?\b/i, /\bfib(?:er|re)s?\b/i],
    defaultUnit: "g",
    order: 6,
  },
  {
    canonical: "Total Fat",
    patterns: [/\btotal\s+fats?\b/i, /\bfats?\b/i],
    defaultUnit: "g",
    order: 7,
  },
  {
    canonical: "Saturated Fat",
    patterns: [/\bsaturated\s+fat(?:ty\s+acids?|s)?\b/i, /\bsat\.?\s*fat\b/i],
    defaultUnit: "g",
    order: 8,
  },
  {
    canonical: "Monounsaturated Fat",
    patterns: [/\bmonounsaturated\s+fat(?:ty\s+acids?|s)?\b/i, /\bmufa\b/i],
    defaultUnit: "g",
    order: 9,
  },
  {
    canonical: "Polyunsaturated Fat",
    patterns: [/\bpolyunsaturated\s+fat(?:ty\s+acids?|s)?\b/i, /\bpufa\b/i],
    defaultUnit: "g",
    order: 10,
  },
  {
    canonical: "Unsaturated Fat",
    patterns: [/\bunsaturated\s+fat(?:ty\s+acids?|s)?\b/i],
    defaultUnit: "g",
    order: 11,
  },
  {
    canonical: "Trans Fat",
    patterns: [/\btrans\s+fat(?:ty\s+acids?|s)?\b/i],
    defaultUnit: "g",
    order: 12,
  },
  {
    canonical: "Cholesterol",
    patterns: [/\bcholesterol\b/i, /\bcholestrol\b/i],
    defaultUnit: "mg",
    order: 13,
  },
  {
    canonical: "Sodium",
    patterns: [/\bsodium\b/i, /\bsalt\b/i],
    defaultUnit: "mg",
    order: 14,
  },
  {
    canonical: "Potassium",
    patterns: [/\bpotassium\b/i],
    defaultUnit: "mg",
    order: 15,
  },
  {
    canonical: "Calcium",
    patterns: [/\bcalcium\b/i],
    defaultUnit: "mg",
    order: 16,
  },
  {
    canonical: "Iron",
    patterns: [/\biron\b/i],
    defaultUnit: "mg",
    order: 17,
  },
  {
    canonical: "Magnesium",
    patterns: [/\bmagnesium\b/i],
    defaultUnit: "mg",
    order: 18,
  },
  {
    canonical: "Zinc",
    patterns: [/\bzinc\b/i],
    defaultUnit: "mg",
    order: 19,
  },
  {
    canonical: "Vitamin A",
    patterns: [/\bvitamin\s*a\b/i],
    defaultUnit: "mcg",
    order: 20,
  },
  {
    canonical: "Vitamin C",
    patterns: [/\bvitamin\s*c\b/i],
    defaultUnit: "mg",
    order: 21,
  },
  {
    canonical: "Vitamin D",
    patterns: [/\bvitamin\s*d\b/i],
    defaultUnit: "mcg",
    order: 22,
  },
];

// Order matters: specific subtypes MUST be checked before generic parent nutrients
const PRIORITY_ORDER = [
  "Added Sugars",
  "Total Sugars",
  "Saturated Fat",
  "Monounsaturated Fat",
  "Polyunsaturated Fat",
  "Unsaturated Fat",
  "Trans Fat",
  "Total Fat",
  "Dietary Fiber",
  "Carbohydrates",
];

const MATCH_PRIORITY: NutrientPattern[] = [
  ...PRIORITY_ORDER.map((name) => NUTRIENT_PATTERNS.find((n) => n.canonical === name)!).filter(Boolean),
  ...NUTRIENT_PATTERNS.filter((n) => !PRIORITY_ORDER.includes(n.canonical)),
];

function cleanOcrLine(line: string): string {
  return line
    .replace(/[|¦[\]{}]/g, " ")
    .replace(/\bk[ce]a[l1t]\b/gi, "Kcal")
    .replace(/\bm[gq9]\b/gi, "mg")
    .replace(/(\d+(?:[.,]\d+)?)\s*q\b/gi, "$1 g")
    .replace(/(\d+(?:[.,]\d+)?)\s*gm?s?\b/gi, "$1 g")
    .replace(/(\d),(\d{1,2})\b/g, "$1.$2")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeUnit(rawUnit: string | undefined, defaultUnit: string): string {
  if (!rawUnit) return defaultUnit;
  const u = rawUnit.toLowerCase().trim();
  if (u === "kcal" || u === "cal") return "Kcal";
  if (u === "kj") return "kJ";
  if (u === "mg") return "mg";
  if (u === "mcg" || u === "µg" || u === "ug") return "mcg";
  if (u === "g" || u === "gm" || u === "gms") return "g";
  return rawUnit;
}

/**
 * Parse raw OCR text from a nutrition label into structured ProductNutritionFact rows.
 */
export function parseNutritionText(rawText: string): ProductNutritionFact[] {
  if (!rawText || !rawText.trim()) return [];

  const lines = rawText
    .split(/\r?\n/)
    .map(cleanOcrLine)
    .filter((l) => l.length >= 3);

  const found = new Map<string, { fact: ProductNutritionFact; order: number }>();

  for (const line of lines) {
    // Skip pure header lines
    if (/^(nutritional?\s+(facts?|information|value)|serving\s+size|per\s+100\s*g|%\s*(dv|rda))/i.test(line)) {
      continue;
    }

    let matchedDef: NutrientPattern | null = null;
    let matchIndex = -1;
    let matchEnd = -1;

    for (const def of MATCH_PRIORITY) {
      for (const rx of def.patterns) {
        const m = rx.exec(line);
        if (m) {
          matchedDef = def;
          matchIndex = m.index;
          matchEnd = m.index + m[0].length;
          break;
        }
      }
      if (matchedDef) break;
    }

    if (!matchedDef || matchIndex < 0) continue;

    // Inspect the remainder of the line after the nutrient label
    let rest = line.slice(matchEnd).trim();
    if (!rest) continue;

    // Detect unit hint in parentheses right after nutrient name, e.g. "Sodium (mg) 726.9" or "Energy (kcal) 439.3"
    let headerUnitHint: string | undefined;
    const unitHintMatch = rest.match(/^\(\s*(kcal|kj|mcg|µg|ug|mg|gms?|g)\s*\)/i);
    if (unitHintMatch) {
      headerUnitHint = unitHintMatch[1];
      rest = rest.slice(unitHintMatch[0].length).trim();
    } else {
      // Also strip generic parenthetical notes like "(of which ...)" or "(kcal/100g)"
      const parenUnit = rest.match(/^\(([^)]*)\)/);
      if (parenUnit) {
        const innerUnit = parenUnit[1].match(/\b(kcal|kj|mcg|µg|ug|mg|gms?|g)\b/i);
        if (innerUnit) headerUnitHint = innerUnit[1];
        rest = rest.slice(parenUnit[0].length).trim();
      }
    }

    // Strip leading punctuation like ":" or "-"
    rest = rest.replace(/^[:\-–—•]+/, "").trim();
    if (!rest) continue;

    // Extract percentage values (for % Daily Value / % RDA)
    const pctMatches = Array.from(rest.matchAll(/(\d+(?:\.\d+)?)\s*%/g));
    const dailyValue = pctMatches.length > 0 ? `${pctMatches[pctMatches.length - 1][1]}%` : "-";

    // Strip percentages so we cleanly find the primary quantity + unit (Per 100g)
    const withoutPct = rest.replace(/(\d+(?:\.\d+)?)\s*%/g, " ").trim();

    // Special case for Energy when both kJ and Kcal appear (e.g. "1838 kJ / 439.3 Kcal")
    let valueMatch: RegExpMatchArray | null = null;
    if (matchedDef.canonical === "Energy") {
      valueMatch = withoutPct.match(/(\d+(?:\.\d+)?)\s*(kcal|cal)\b/i);
    }

    // Match patterns like "ND < 0.1 g", "< 0.1 mg", "439.3 Kcal", "6.45 g", "Nil", "Traces"
    if (!valueMatch) {
      valueMatch =
        withoutPct.match(/(ND\s*<\s*\d+(?:\.\d+)?)\s*(kcal|kj|mcg|µg|ug|mg|gms?|g)?/i) ||
        withoutPct.match(/(<\s*\d+(?:\.\d+)?)\s*(kcal|kj|mcg|µg|ug|mg|gms?|g)?/i) ||
        withoutPct.match(/(\d+(?:\.\d+)?)\s*(kcal|kj|mcg|µg|ug|mg|gms?|g)?/i);
    }

    let per100g = "";
    if (valueMatch) {
      const numPart = valueMatch[1].replace(/\s+/g, " ").trim();
      const unitPart = normalizeUnit(valueMatch[2] || headerUnitHint, matchedDef.defaultUnit);
      per100g = `${numPart} ${unitPart}`;
    } else if (/\b(nil|nd|traces|not\s+detected)\b/i.test(withoutPct)) {
      const token = withoutPct.match(/\b(nil|nd|traces|not\s+detected)\b/i)?.[1] || "0";
      per100g = token.toUpperCase() === "ND" ? `ND 0 ${matchedDef.defaultUnit}` : token;
    } else {
      continue;
    }

    const existing = found.get(matchedDef.canonical);
    // Prefer entry that includes a %DV or explicit unit if duplicate line occurred
    if (!existing || (existing.fact.dailyValue === "-" && dailyValue !== "-")) {
      found.set(matchedDef.canonical, {
        fact: {
          nutrient: matchedDef.canonical,
          per100g,
          dailyValue,
        },
        order: matchedDef.order,
      });
    }
  }

  return Array.from(found.values())
    .sort((a, b) => a.order - b.order)
    .map((entry) => entry.fact);
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

/**
 * Preprocess an image on an HTML5 canvas to improve OCR accuracy on snack packet labels:
 * - Scales small images up for readable glyphs
 * - Converts to grayscale with contrast stretch
 * - Optionally inverts if the label uses light text on a dark background
 */
async function preprocessCanvasDataUrl(
  srcDataUrl: string,
  forceInvert?: boolean
): Promise<string> {
  const img = await loadImageElement(srcDataUrl);
  const minWidth = 1400;
  const maxWidth = 2200;
  let targetW = img.naturalWidth || img.width;
  let targetH = img.naturalHeight || img.height;

  if (targetW < minWidth && targetW > 0) {
    const scale = minWidth / targetW;
    targetW = Math.round(targetW * scale);
    targetH = Math.round(targetH * scale);
  } else if (targetW > maxWidth) {
    const scale = maxWidth / targetW;
    targetW = Math.round(targetW * scale);
    targetH = Math.round(targetH * scale);
  }

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return srcDataUrl;

  ctx.drawImage(img, 0, 0, targetW, targetH);
  const imageData = ctx.getImageData(0, 0, targetW, targetH);
  const data = imageData.data;

  // Convert to grayscale and gather histogram bounds
  let minLum = 255;
  let maxLum = 0;
  let sumLum = 0;
  const pixelCount = data.length / 4;
  const lum = new Uint8ClampedArray(pixelCount);

  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const g = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    lum[p] = g;
    sumLum += g;
    if (g < minLum) minLum = g;
    if (g > maxLum) maxLum = g;
  }

  const avgLum = sumLum / Math.max(1, pixelCount);
  const shouldInvert = forceInvert !== undefined ? forceInvert : avgLum < 105;
  const range = Math.max(1, maxLum - minLum);

  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    // Stretch contrast slightly with gentle S-curve
    let normalized = ((lum[p] - minLum) / range) * 255;
    if (shouldInvert) {
      normalized = 255 - normalized;
    }
    // Boost contrast around midpoint
    const boosted = Math.max(0, Math.min(255, (normalized - 128) * 1.35 + 128));
    data[i] = boosted;
    data[i + 1] = boosted;
    data[i + 2] = boosted;
    data[i + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL("image/png");
}

function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

/**
 * Scan/extract nutrition facts from an uploaded or captured packet photo.
 * 1. Tries /api/parse-nutrition (Gemini Vision if GEMINI_API_KEY is configured on Vercel).
 * 2. Falls back seamlessly to client-side Canvas preprocessing + Tesseract.js OCR + Nutrition Parser.
 */
export async function extractNutritionFromImage(
  fileOrBlob: Blob,
  onProgress?: (progressPct: number, statusLabel: string) => void
): Promise<OcrScanResult> {
  onProgress?.(10, "Preparing image...");
  const originalDataUrl = await fileToDataUrl(fileOrBlob);
  const mimeType = fileOrBlob.type || "image/jpeg";

  // 1. Optional AI vision endpoint if configured on backend
  try {
    onProgress?.(20, "Checking AI label scanner...");
    const resp = await fetch("/api/parse-nutrition", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64: originalDataUrl, mimeType }),
    });
    if (resp.ok) {
      const json = await resp.json();
      if (json?.configured && Array.isArray(json.facts) && json.facts.length > 0) {
        onProgress?.(100, "Nutrition facts extracted!");
        return {
          facts: json.facts,
          rawText: JSON.stringify(json.facts, null, 2),
          source: "gemini",
        };
      }
    }
  } catch (err) {
    console.warn("AI parse endpoint unavailable, using local OCR:", err);
  }

  // 2. Client-side Canvas preprocessing + Tesseract.js OCR
  onProgress?.(30, "Enhancing label contrast...");
  const processedUrl = await preprocessCanvasDataUrl(originalDataUrl);

  onProgress?.(40, "Loading OCR engine...");
  const { createWorker } = await import("tesseract.js");

  const worker = await createWorker("eng", 1, {
    logger: (m) => {
      if (m.status === "recognizing text" && typeof m.progress === "number") {
        onProgress?.(Math.round(45 + m.progress * 45), "Reading nutrition table...");
      }
    },
  });

  try {
    const firstPass = await worker.recognize(processedUrl);
    let rawText = firstPass.data.text || "";
    let facts = parseNutritionText(rawText);

    // If few facts matched, try an inverted contrast pass (common for white-on-dark packets)
    if (facts.length < 3) {
      onProgress?.(92, "Retrying with inverted contrast...");
      const invertedUrl = await preprocessCanvasDataUrl(originalDataUrl, true);
      const secondPass = await worker.recognize(invertedUrl);
      const secondFacts = parseNutritionText(secondPass.data.text || "");
      if (secondFacts.length > facts.length) {
        facts = secondFacts;
        rawText = secondPass.data.text || rawText;
      }
    }

    onProgress?.(100, facts.length > 0 ? `Extracted ${facts.length} nutrients!` : "Scan complete");
    return {
      facts,
      rawText: rawText.trim(),
      source: "ocr",
    };
  } finally {
    await worker.terminate();
  }
}
