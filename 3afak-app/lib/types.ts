// Types partagés du prototype 3afak.

export type CategoryId = "sante" | "artisanat" | "beaute" | "restauration" | "admin";

export interface Category {
  id: CategoryId;
  label: string;
  darija: string;
  icon: string;
  color: string;
}

/** Les 5 composantes publiques du Trust Score, chacune notée de 0 à 100. */
export interface TrustComponents {
  certificats: number; // documents officiels vérifiés (Niveau 1)
  terrain: number; // visite Inspecteur Mystère (Niveau 3)
  avisOtp: number; // avis vérifiés par OTP (Niveau 2)
  reactivite: number; // délai et taux de réponse
  anciennete: number; // durée de présence active sur la plateforme
}

export interface Review {
  author: string;
  date: string; // ISO
  rating: number; // 1 à 5
  text: string;
  otpVerified: boolean;
}

export interface Pro {
  id: string;
  name: string;
  category: CategoryId;
  specialty: string;
  keywords: string[];
  quartier: string;
  ville: string;
  phone: string;
  languages: string[];
  priceHint: string;
  hours: string;
  availableNow: boolean;
  badges: string[];
  plan: "Gratuit" | "Vérifié" | "Pro" | "Multi-sites";
  lastInspection?: string;
  trust: TrustComponents;
  reviews: Review[];
}

export interface AdminStep {
  title: string;
  darija: string;
}

export interface AdminGuide {
  slug: string;
  title: string;
  darijaTitle: string;
  keywords: string[];
  documents: string[];
  cost: string;
  delay: string;
  where: string;
  officialUrl: string;
  steps: AdminStep[];
  reviewedAt: string;
}
