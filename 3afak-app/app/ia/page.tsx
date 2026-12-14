import type { Metadata } from "next";
import ReviewLab from "@/components/ReviewLab.tsx";
import { PROS } from "@/lib/data.ts";
import { bestImprovement, proScore } from "@/lib/trust.ts";

export const metadata: Metadata = { title: "Labo IA — 3afak" };

export default function IaLab() {
  return (
    <main className="wrap section">
      <h1>Labo IA</h1>
      <p className="muted">Les briques d&apos;intelligence artificielle de 3afak, testables en direct. Sans clé API, chaque brique fonctionne en mode règles.</p>
      <ReviewLab />
      <div className="card" style={{ marginTop: 14 }}>
        <h2>📈 Coach IA des professionnels</h2>
        <p className="muted">Ce que le rapport WhatsApp mensuel dirait à chaque pro : l&apos;action qui fait gagner le plus de points.</p>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: ".9rem" }}>
          <thead><tr><th align="left">Pro</th><th>Score</th><th align="left">Action recommandée</th><th>Gain</th></tr></thead>
          <tbody>
            {PROS.map((p) => {
              const t = bestImprovement(p.trust);
              return (
                <tr key={p.id} style={{ borderTop: "1px solid var(--line)" }}>
                  <td>{p.name}</td><td align="center">{proScore(p)}</td><td>{t.advice}</td><td align="center">+{t.gain}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
