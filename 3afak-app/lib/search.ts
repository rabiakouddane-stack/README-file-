// Recherche multilingue Darija (latin « arabizi » et arabe) / Français.
// Sert de repli sans clé API, et d'outil `search_pros` appelé par l'agent Lokaly AI.

import { ADMIN_GUIDES, PROS } from "./data.ts";
import { proScore } from "./trust.ts";
import type { AdminGuide, CategoryId, Pro } from "./types.ts";

/** Minuscules, sans accents, chiffres arabizi conservés (3 = ع, 7 = ح, 9 = ق). */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Vocabulaire Darija / arabe / français → catégorie.
const CATEGORY_LEXICON: Record<CategoryId, string[]> = {
  sante: ["tbib", "tbiba", "medecin", "docteur", "dentiste", "snan", "pharmacie", "clinique", "sbitar", "طبيب", "سنان", "صحة", "mrid", "fievre"],
  artisanat: ["plombier", "bloumbi", "lma", "fuite", "electricien", "trisinti", "do", "maalem", "m3allem", "bricoleur", "peintre", "menuisier", "بلومبي", "تريسيان", "معلم"],
  beaute: ["coiffeuse", "coiffeur", "salon", "7jama", "7allaq", "hammam", "ongles", "barber", "megass", "حلاق", "حجامة", "صالون"],
  restauration: ["resto", "restaurant", "makla", "tajine", "snack", "cafe", "9hwa", "ftour", "ماكلة", "مطعم", "قهوة"],
  admin: ["cin", "lakart", "passeport", "baspor", "cnss", "daman", "wra9", "lwra9", "auto entrepreneur", "watiqa", "لاكارط", "الباسبور", "الضمان", "وراق"],
};

const QUARTIERS = ["mimosas", "bir rami", "maamora", "agdal", "maarif", "gauthier", "centre"];

export interface SearchIntent {
  category?: CategoryId;
  quartier?: string;
  availableNow: boolean;
  hygiene: boolean;
  insured: boolean;
  language?: string;
  terms: string[];
}

export function parseIntent(query: string): SearchIntent {
  const q = normalize(query);
  const words = q.split(" ").filter(Boolean);
  let category: CategoryId | undefined;
  let bestHits = 0;
  for (const [cat, lex] of Object.entries(CATEGORY_LEXICON) as [CategoryId, string[]][]) {
    const hits = lex.filter((w) => q.includes(normalize(w))).length;
    if (hits > bestHits) {
      bestHits = hits;
      category = cat;
    }
  }
  return {
    category,
    quartier: QUARTIERS.find((qt) => q.includes(qt)),
    availableNow: /(maintenant|daba|urgence|urgent|direct|دابا|ouvert)/.test(q),
    hygiene: /(hygiene|nqi|n9i|propre|sterilis|sber3u|onssa)/.test(q),
    insured: /(assurance|assure|rc pro)/.test(q),
    language: /(darija|kay hder|يهضر)/.test(q) ? "Darija" : /(anglais|english)/.test(q) ? "Anglais" : undefined,
    terms: words,
  };
}

export interface ProResult {
  pro: Pro;
  score: number;
  relevance: number;
  reasons: string[];
}

export function searchPros(query: string, limit = 5): { intent: SearchIntent; results: ProResult[] } {
  const intent = parseIntent(query);
  const results: ProResult[] = [];

  for (const pro of PROS) {
    const reasons: string[] = [];
    let relevance = 0;
    const haystack = normalize([pro.name, pro.specialty, pro.quartier, ...pro.keywords].join(" "));

    if (intent.category) {
      if (pro.category !== intent.category) continue;
      relevance += 3;
    }
    for (const t of intent.terms) if (t.length > 2 && haystack.includes(t)) relevance += 1;
    if (intent.quartier) {
      if (normalize(pro.quartier) === intent.quartier) {
        relevance += 2;
        reasons.push(`Quartier ${pro.quartier}`);
      } else relevance -= 1;
    }
    if (intent.availableNow) {
      if (!pro.availableNow) continue;
      reasons.push("Disponible maintenant");
    }
    if (intent.hygiene) {
      const ok = pro.badges.some((b) => /hygi|onssa|steril/i.test(b));
      if (!ok) continue;
      reasons.push("Badge hygiène vérifié");
    }
    if (intent.insured) {
      if (!pro.badges.some((b) => /assurance/i.test(b))) continue;
      reasons.push("Assurance RC Pro vérifiée");
    }
    if (intent.language) {
      if (!pro.languages.includes(intent.language)) continue;
      reasons.push(`Parle ${intent.language}`);
    }
    if (relevance <= 0 && !intent.category) continue;
    results.push({ pro, score: proScore(pro), relevance, reasons });
  }

  // Tri par défaut : Trust Score d'abord, la pertinence départage (jamais le plan payant).
  results.sort((a, b) => b.score + b.relevance * 2 - (a.score + a.relevance * 2));
  return { intent, results: results.slice(0, limit) };
}

export function searchGuides(query: string): AdminGuide[] {
  const q = normalize(query);
  return ADMIN_GUIDES.filter((g) => g.keywords.some((k) => q.includes(normalize(k))) || q.includes(normalize(g.title)));
}
