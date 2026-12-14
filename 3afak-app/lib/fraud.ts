// Couche 3 de l'anti-fake OTP : détection automatique des avis suspects.
// Version à règles (repli hors-ligne). Avec une clé API, /api/reviews/analyze
// ajoute l'analyse Claude, qui comprend la Darija et le contexte.

import { normalize } from "./search.ts";

export interface FraudSignal {
  code: string;
  label: string;
  weight: number;
}

export interface FraudReport {
  risk: number; // 0 à 100
  verdict: "publier" | "relecture humaine" | "bloquer";
  signals: FraudSignal[];
}

const PROMO = /(whatsapp|wa\.me|https?:|www\.|promo|code|appelez|contact(ez)?\s*moi|\+?212\s?\d|06\d{8}|07\d{8})/i;
const INSULT = /(arnaque|voleur|chfar|nasab|escroc|clochard)/i;
const SUPERLATIVE = /(meilleur|parfait|incroyable|100%|top top|zwin bzaf bzaf)/i;

export function analyzeReviewLocally(input: { text: string; rating: number; otpVerified: boolean; reviewsSameDevice24h?: number }): FraudReport {
  const signals: FraudSignal[] = [];
  const text = input.text.trim();
  const words = normalize(text).split(" ").filter(Boolean);

  if (!input.otpVerified) signals.push({ code: "no_otp", label: "Aucune prestation confirmée par OTP", weight: 45 });
  if (words.length < 4) signals.push({ code: "too_short", label: "Avis trop court pour être informatif", weight: 15 });
  if (PROMO.test(text)) signals.push({ code: "promo", label: "Contient un lien, un numéro ou de la publicité", weight: 35 });
  if (INSULT.test(text)) signals.push({ code: "insult", label: "Accusation ou insulte à modérer", weight: 25 });
  if ((input.rating === 5 || input.rating === 1) && SUPERLATIVE.test(text) && words.length < 12)
    signals.push({ code: "extreme", label: "Note extrême + superlatifs sans détail concret", weight: 20 });
  const letters = text.replace(/[^A-Za-z]/g, "");
  if (letters.length > 10 && letters.replace(/[^A-Z]/g, "").length / letters.length > 0.6)
    signals.push({ code: "caps", label: "Texte majoritairement en majuscules", weight: 10 });
  if (/(.)\1{4,}/.test(text)) signals.push({ code: "repeat", label: "Caractères répétés (spam)", weight: 10 });
  if ((input.reviewsSameDevice24h ?? 0) >= 3)
    signals.push({ code: "burst", label: "Plusieurs avis depuis le même appareil en 24h", weight: 40 });

  const risk = Math.min(100, signals.reduce((s, x) => s + x.weight, 0));
  const verdict = risk >= 60 ? "bloquer" : risk >= 25 ? "relecture humaine" : "publier";
  return { risk, verdict, signals };
}
