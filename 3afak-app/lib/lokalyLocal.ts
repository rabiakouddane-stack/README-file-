// Lokaly AI hors-ligne : mêmes données, réponse construite par règles.
// Utilisé sans clé API, et dans la version HTML autonome de l'application.

import { searchGuides, searchPros } from "./search.ts";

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
