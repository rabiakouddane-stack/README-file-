import Link from "next/link";
import { getCategory } from "@/lib/data.ts";
import { proScore, trustLevel } from "@/lib/trust.ts";
import type { Pro } from "@/lib/types.ts";

export function ScoreDot({ score }: { score: number }) {
  const lvl = trustLevel(score);
  return (
    <span className={`score ${lvl.tone}`} title={`Trust Score ${score}/100 — ${lvl.label}`}>
      {score}
    </span>
  );
}

export default function ProCard({ pro, reasons = [] }: { pro: Pro; reasons?: string[] }) {
  const score = proScore(pro);
  const cat = getCategory(pro.category);
  return (
    <Link href={`/pro/${pro.id}`} className="card" style={{ textDecoration: "none", display: "block" }}>
      <div className="row">
        <ScoreDot score={score} />
        <div>
          <strong>{pro.name}</strong>
          <div className="muted">
            {cat?.icon} {pro.specialty} · {pro.quartier}
            {pro.availableNow ? " · 🟢 Dispo" : ""}
          </div>
        </div>
      </div>
      <div style={{ marginTop: 8 }}>
        {pro.badges.slice(0, 3).map((b) => (
          <span key={b} className="badge">✓ {b}</span>
        ))}
        {reasons.map((r) => (
          <span key={r} className="badge plan">{r}</span>
        ))}
      </div>
    </Link>
  );
}
