// Point d'entrée de la version HTML autonome (sans serveur) : expose la logique 3afak au navigateur.
export { ADMIN_GUIDES, CATEGORIES, PROS, getCategory, getGuide, getPro } from "./data.ts";
export { searchGuides, searchPros } from "./search.ts";
export { TRUST_LABELS, TRUST_WEIGHTS, bestImprovement, proScore, trustLevel } from "./trust.ts";
export { analyzeReviewLocally } from "./fraud.ts";
export { localLokaly } from "./lokalyLocal.ts";
