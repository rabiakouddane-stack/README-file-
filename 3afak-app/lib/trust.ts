// Trust Score public — formule publiée (dossier 3afak, section 09) :
// 30% certificats + 25% vérification terrain + 25% avis OTP + 10% réactivité + 10% ancienneté.
// Règle d'or : un abonnement payant n'achète JAMAIS un meilleur score.

import type { Pro, TrustComponents } from "./types.ts";

export const TRUST_WEIGHTS: Record<keyof TrustComponents, number> = {
  certificats: 0.3,
  terrain: 0.25,
  avisOtp: 0.25,
  reactivite: 0.1,
  anciennete: 0.1,
};

export const TRUST_LABELS: Record<keyof TrustComponents, string> = {
  certificats: "Certificats officiels",
  terrain: "Vérification terrain",
  avisOtp: "Avis vérifiés OTP",
  reactivite: "Réactivité",
  anciennete: "Ancienneté",
};

export function trustScore(c: TrustComponents): number {
  let total = 0;
  for (const key of Object.keys(TRUST_WEIGHTS) as (keyof TrustComponents)[]) {
    const v = Math.max(0, Math.min(100, c[key]));
    total += v * TRUST_WEIGHTS[key];
  }
  return Math.round(total);
}

export function trustLevel(score: number): { label: string; tone: "high" | "mid" | "low" } {
  if (score >= 80) return { label: "Très fiable", tone: "high" };
  if (score >= 60) return { label: "Fiable", tone: "mid" };
  return { label: "En cours de vérification", tone: "low" };
}

/**
 * Coaching IA explicable : la composante qui ferait gagner le plus de points
 * au professionnel si elle passait à 100. Sert au rapport WhatsApp mensuel.
 */
export function bestImprovement(c: TrustComponents): { key: keyof TrustComponents; gain: number; advice: string } {
  const advice: Record<keyof TrustComponents, string> = {
    certificats: "Téléversez vos documents officiels (Registre de commerce, ONSSA, Ordre…) pour validation.",
    terrain: "Demandez une visite Inspecteur Mystère (incluse dans la formule Pro).",
    avisOtp: "Invitez vos clients à laisser un avis vérifié par SMS après chaque prestation.",
    reactivite: "Répondez aux messages et aux avis en moins de 24h.",
    anciennete: "Le score monte avec l'ancienneté : gardez votre fiche active et à jour.",
  };
  let best: keyof TrustComponents = "certificats";
  let bestGain = -1;
  // L'ancienneté ne dépend pas d'une action du pro : on ne la conseille pas.
  for (const key of (Object.keys(TRUST_WEIGHTS) as (keyof TrustComponents)[]).filter((k) => k !== "anciennete")) {
    const gain = (100 - c[key]) * TRUST_WEIGHTS[key];
    if (gain > bestGain) {
      bestGain = gain;
      best = key;
    }
  }
  return { key: best, gain: Math.round(bestGain), advice: advice[best] };
}

export const proScore = (p: Pro) => trustScore(p.trust);
