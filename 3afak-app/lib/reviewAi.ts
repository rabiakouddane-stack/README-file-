// Analyse d'avis par Claude : détection de faux avis + extraction des critères
// sectoriels (fraîcheur, stérilisation, respect du devis…), en Darija comme en français.
// Le verdict final combine les règles locales et Claude ; un humain relit les cas limites.

import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { analyzeReviewLocally, type FraudReport } from "./fraud.ts";
import { LOKALY_MODEL, hasClaudeCredentials } from "./lokaly.ts";

export const ReviewInsightSchema = z.object({
  fake_probability: z.number().describe("Probabilité 0 à 1 que l'avis soit faux, acheté ou hors sujet"),
  reasons: z.array(z.string()).describe("Raisons courtes en français"),
  sentiment: z.enum(["positif", "neutre", "negatif"]),
  language: z.enum(["darija_latin", "darija_arabe", "francais", "arabe", "mixte", "autre"]),
  criteria: z
    .array(z.object({ name: z.string(), assessment: z.enum(["positif", "negatif", "mentionne"]) }))
    .describe("Critères sectoriels concrets évoqués : propreté, ponctualité, respect du devis, stérilisation, fraîcheur, prix…"),
  french_translation: z.string().describe("Traduction française fidèle de l'avis"),
});

export type ReviewInsight = z.infer<typeof ReviewInsightSchema>;

export interface ReviewAnalysis {
  local: FraudReport;
  ai: ReviewInsight | null;
  finalRisk: number;
  verdict: FraudReport["verdict"];
  mode: "claude" | "local";
}

const JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["fake_probability", "reasons", "sentiment", "language", "criteria", "french_translation"],
  properties: {
    fake_probability: { type: "number" },
    reasons: { type: "array", items: { type: "string" } },
    sentiment: { type: "string", enum: ["positif", "neutre", "negatif"] },
    language: { type: "string", enum: ["darija_latin", "darija_arabe", "francais", "arabe", "mixte", "autre"] },
    criteria: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "assessment"],
        properties: { name: { type: "string" }, assessment: { type: "string", enum: ["positif", "negatif", "mentionne"] } },
      },
    },
    french_translation: { type: "string" },
  },
} as const;

export async function analyzeReview(input: {
  text: string;
  rating: number;
  otpVerified: boolean;
  category?: string;
  reviewsSameDevice24h?: number;
}): Promise<ReviewAnalysis> {
  const local = analyzeReviewLocally(input);
  if (!hasClaudeCredentials()) return { local, ai: null, finalRisk: local.risk, verdict: local.verdict, mode: "local" };

  const client = new Anthropic();
  const response = await client.beta.messages.create({
    model: LOKALY_MODEL,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: JSON_SCHEMA } },
    system:
      "Tu es le modérateur anti-fake de 3afak (Maroc). Tu évalues si un avis client est authentique et utile. Indices de faux avis : publicité, coordonnées, absence de détail vécu, superlatifs génériques, attaque d'un concurrent, hors sujet. Un avis court mais concret et plausible n'est pas faux. Tu comprends la Darija en arabizi (3=ع, 7=ح, 9=ق) et en arabe.",
    messages: [
      {
        role: "user",
        content: `Catégorie : ${input.category ?? "inconnue"}\nNote : ${input.rating}/5\nPrestation confirmée par OTP : ${input.otpVerified ? "oui" : "non"}\nAvis :\n"""${input.text}"""`,
      },
    ],
  });

  if (response.stop_reason === "refusal") return { local, ai: null, finalRisk: local.risk, verdict: local.verdict, mode: "local" };

  const text = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  const parsed = ReviewInsightSchema.safeParse(JSON.parse(text));
  if (!parsed.success) return { local, ai: null, finalRisk: local.risk, verdict: local.verdict, mode: "local" };

  const ai = parsed.data;
  // Combinaison prudente : on garde le plus élevé des deux risques.
  const finalRisk = Math.round(Math.max(local.risk, ai.fake_probability * 100));
  const verdict = finalRisk >= 60 ? "bloquer" : finalRisk >= 25 ? "relecture humaine" : "publier";
  return { local, ai, finalRisk, verdict, mode: "claude" };
}
