// Lokaly AI — assistant agentique Darija-natif.
// Claude choisit lui-même ses outils (recherche de pros, fiche, démarches admin)
// et ne répond qu'à partir des données 3afak : pas d'invention de professionnels.

import Anthropic from "@anthropic-ai/sdk";
import { getGuide, getPro } from "./data.ts";
import { searchGuides, searchPros } from "./search.ts";
import { TRUST_LABELS, TRUST_WEIGHTS, bestImprovement, proScore } from "./trust.ts";

export const LOKALY_MODEL = "claude-opus-5-5";
const MAX_TOOL_ROUNDS = 6;

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface LokalyReply {
  text: string;
  proIds: string[];
  guideSlugs: string[];
  mode: "claude" | "local";
}

const SYSTEM_PROMPT = `Tu es Lokaly AI, l'assistant de 3afak (« Trouve. Vérifie. Agis. » — قلب، تأكد، دير), plateforme marocaine de confiance pour trouver et vérifier un professionnel. Ville pilote : Kénitra, quartier Mimosas. Catégories : Santé, Artisanat & BTP, Beauté, Restauration, Admin marocaine.

Règles :
- Réponds dans la langue et l'écriture de l'utilisateur : Darija en lettres latines (arabizi : 3, 7, 9), Darija en arabe, ou français. Ton chaleureux, direct, comme un ami qui connaît la ville. Réponses courtes, lisibles sur mobile.
- Pour toute recommandation, appelle d'abord search_pros ou get_pro. Ne cite jamais un professionnel, un prix ou un badge absent des résultats des outils.
- Pour une démarche administrative, appelle search_admin_guides puis get_admin_guide, donne les étapes numérotées et rappelle que coûts et délais sont à vérifier sur le site officiel.
- Explique toujours pourquoi un pro est recommandé (Trust Score sur 100, badges vérifiés, avis OTP). Le Trust Score ne s'achète pas : un abonnement payant ne change jamais le classement organique.
- Termine par l'action suivante (appeler, WhatsApp, ouvrir la fiche).
- Urgence médicale grave : conseille d'appeler le 15 (SAMU) ou le 141 avant toute recherche.
- Ne demande ni ne stocke de données personnelles sensibles (CIN, santé) : conformité loi 09-08 / CNDP.`;

const tools: Anthropic.Beta.BetaTool[] = [
  {
    name: "search_pros",
    description:
      "Cherche des professionnels vérifiés 3afak. Accepte une requête libre en Darija, arabe ou français (métier, quartier, 'daba' pour disponible maintenant, 'hygiène', 'assurance'). Renvoie les pros triés par Trust Score.",
    strict: true,
    input_schema: {
      type: "object",
      properties: { query: { type: "string", description: "Requête de l'utilisateur reformulée, ex. 'plombier Mimosas daba'" } },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "get_pro",
    description: "Détail d'un professionnel : Trust Score et ses 5 composantes, badges, horaires, prix indicatifs, avis OTP.",
    strict: true,
    input_schema: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    name: "search_admin_guides",
    description: "Cherche une fiche de démarche administrative marocaine (CIN, passeport, CNSS, auto-entrepreneur…).",
    strict: true,
    input_schema: {
      type: "object",
      properties: { query: { type: "string" } },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "get_admin_guide",
    description: "Contenu complet d'une fiche administrative : documents, coût, délai, lieu, étapes en Darija, lien officiel.",
    strict: true,
    input_schema: {
      type: "object",
      properties: { slug: { type: "string" } },
      required: ["slug"],
      additionalProperties: false,
    },
  },
];

interface ToolContext {
  proIds: Set<string>;
  guideSlugs: Set<string>;
}

function runTool(name: string, input: Record<string, unknown>, ctx: ToolContext): { content: string; isError: boolean } {
  const str = (k: string) => (typeof input[k] === "string" ? (input[k] as string) : "");
  switch (name) {
    case "search_pros": {
      const { intent, results } = searchPros(str("query"));
      results.forEach((r) => ctx.proIds.add(r.pro.id));
      return {
        isError: false,
        content: JSON.stringify({
          intent,
          results: results.map((r) => ({
            id: r.pro.id,
            name: r.pro.name,
            specialty: r.pro.specialty,
            quartier: r.pro.quartier,
            trustScore: r.score,
            badges: r.pro.badges,
            availableNow: r.pro.availableNow,
            priceHint: r.pro.priceHint,
            reasons: r.reasons,
          })),
        }),
      };
    }
    case "get_pro": {
      const pro = getPro(str("id"));
      if (!pro) return { isError: true, content: `Aucun pro avec l'id ${str("id")}` };
      ctx.proIds.add(pro.id);
      const components = Object.fromEntries(
        (Object.keys(TRUST_WEIGHTS) as (keyof typeof TRUST_WEIGHTS)[]).map((k) => [TRUST_LABELS[k], `${pro.trust[k]}/100 (poids ${TRUST_WEIGHTS[k] * 100}%)`]),
      );
      return {
        isError: false,
        content: JSON.stringify({ ...pro, trustScore: proScore(pro), trustComponents: components, improvement: bestImprovement(pro.trust) }),
      };
    }
    case "search_admin_guides": {
      const guides = searchGuides(str("query"));
      return { isError: false, content: JSON.stringify(guides.map((g) => ({ slug: g.slug, title: g.title, darijaTitle: g.darijaTitle }))) };
    }
    case "get_admin_guide": {
      const guide = getGuide(str("slug"));
      if (!guide) return { isError: true, content: `Fiche inconnue : ${str("slug")}` };
      ctx.guideSlugs.add(guide.slug);
      return { isError: false, content: JSON.stringify(guide) };
    }
    default:
      return { isError: true, content: `Outil inconnu : ${name}` };
  }
}

export function hasClaudeCredentials(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

export async function askLokaly(history: ChatTurn[]): Promise<LokalyReply> {
  if (!hasClaudeCredentials()) return localLokaly(history);

  const client = new Anthropic();
  const ctx: ToolContext = { proIds: new Set(), guideSlugs: new Set() };
  const messages: Anthropic.Beta.BetaMessageParam[] = history.map((t) => ({ role: t.role, content: t.content }));

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const response = await client.beta.messages.create({
      model: LOKALY_MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      cache_control: { type: "ephemeral" },
      system: SYSTEM_PROMPT,
      tools,
      messages,
    });

    if (response.stop_reason === "refusal") {
      return { text: "Smeh liya, ma n9derch njaweb 3la had s-su2al. Jerreb t9elleb 3la pro wla 3la chi démarche.", proIds: [], guideSlugs: [], mode: "claude" };
    }

    const toolUses = response.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
    if (response.stop_reason !== "tool_use" || toolUses.length === 0) {
      const text = response.content
        .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .trim();
      return { text, proIds: [...ctx.proIds], guideSlugs: [...ctx.guideSlugs], mode: "claude" };
    }

    messages.push({ role: "assistant", content: response.content });
    const results: Anthropic.Beta.BetaToolResultBlockParam[] = toolUses.map((tu) => {
      const r = runTool(tu.name, tu.input as Record<string, unknown>, ctx);
      return { type: "tool_result", tool_use_id: tu.id, content: r.content, is_error: r.isError };
    });
    messages.push({ role: "user", content: results });
  }

  return {
    text: "Voici ce que j'ai trouvé — ouvrez les fiches ci-dessous pour comparer.",
    proIds: [...ctx.proIds],
    guideSlugs: [...ctx.guideSlugs],
    mode: "claude",
  };
}

/** Repli sans clé API : mêmes outils, réponse construite par règles. */
export function localLokaly(history: ChatTurn[]): LokalyReply {
  const last = [...history].reverse().find((t) => t.role === "user")?.content ?? "";
  const guides = searchGuides(last);
  if (guides.length > 0) {
    const g = guides[0];
    const steps = g.steps.map((s, i) => `${i + 1}. ${s.title} — ${s.darija}`).join("\n");
    return {
      text: `📋 ${g.title} (${g.darijaTitle})\n${steps}\n\nCoût : ${g.cost} · Délai : ${g.delay}\nÀ vérifier sur ${g.officialUrl}`,
      proIds: [],
      guideSlugs: [g.slug],
      mode: "local",
    };
  }
  const { results } = searchPros(last, 3);
  if (results.length === 0) {
    return {
      text: "Ma l9itch chi pro li kay tsaweb had t-talab f Mimosas. Jerreb b kelma okhra (ex. « plombier daba », « tbib Darija », « resto hygiène »).",
      proIds: [],
      guideSlugs: [],
      mode: "local",
    };
  }
  const lines = results.map(
    (r, i) => `${i + 1}. ${r.pro.name} — ${r.pro.specialty}, Trust Score ${r.score}/100${r.reasons.length ? ` (${r.reasons.join(", ")})` : ""}`,
  );
  return {
    text: `Hahoma li l9it, mrettbin b Trust Score :\n${lines.join("\n")}\n\nDouz l-fiche bach tchouf l-badges w l-avis OTP, wla sifet WhatsApp direct.`,
    proIds: results.map((r) => r.pro.id),
    guideSlugs: [],
    mode: "local",
  };
}
