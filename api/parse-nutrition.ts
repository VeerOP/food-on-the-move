export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return res.status(200).json({ configured: false, facts: [] });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const { imageBase64, mimeType } = body || {};

    if (!imageBase64 || typeof imageBase64 !== "string") {
      return res.status(400).json({ error: "imageBase64 is required" });
    }

    const base64Data = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
    const detectedMime = mimeType || "image/jpeg";

    const prompt = [
      "Extract ALL nutrition facts from this food packet / nutrition label image.",
      "Focus on the 'Per 100g' (or primary serving) column and '% Daily Value' / '% RDA' column if present.",
      "Return ONLY a JSON array of objects with exact keys:",
      '  "nutrient": string (e.g. "Energy", "Protein", "Carbohydrates", "Total Sugars", "Added Sugars", "Total Fat", "Saturated Fat", "Trans Fat", "Cholesterol", "Sodium", "Dietary Fiber")',
      '  "per100g": string (include unit, e.g. "439.3 Kcal", "6.45 g", "726.9 mg", "ND < 0.1 g")',
      '  "dailyValue": string (e.g. "22.0%", "0.0%", or "-" if not shown)',
      "Be 100% accurate to the numbers printed on the label. Do not invent values.",
    ].join("\n");

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inlineData: { mimeType: detectedMime, data: base64Data } },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      return res.status(200).json({ configured: true, error: errText, facts: [] });
    }

    const json = await response.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
    const parsed = JSON.parse(rawText);
    const facts = Array.isArray(parsed)
      ? parsed
          .filter((item: any) => item && typeof item.nutrient === "string" && item.nutrient.trim())
          .map((item: any) => ({
            nutrient: String(item.nutrient).trim(),
            per100g: String(item.per100g ?? "").trim() || "-",
            dailyValue: String(item.dailyValue ?? "-").trim() || "-",
          }))
      : [];

    return res.status(200).json({ configured: true, facts });
  } catch (err: any) {
    return res.status(200).json({ configured: true, error: err?.message || "Failed to parse nutrition image", facts: [] });
  }
}
