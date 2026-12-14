"use client";

import { useMemo, useState } from "react";
import { getCategory } from "@/lib/data.ts";
import { searchGuides, searchPros } from "@/lib/search.ts";
import ProCard from "./ProCard.tsx";
import Link from "next/link";

const EXAMPLES = ["plombier daba Mimosas", "tbib li kay hder darija", "resto hygiène", "coiffeuse nqiya", "kifach njedded lakart"];

export default function SearchBox() {
  const [q, setQ] = useState("");
  const { intent, results } = useMemo(() => searchPros(q, 6), [q]);
  const guides = useMemo(() => (q ? searchGuides(q) : []), [q]);
  const active = q.trim().length > 1;

  return (
    <>
      <div className="search" role="search">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Métier, besoin ou démarche — en Darija, arabe ou français"
          aria-label="Rechercher un professionnel"
        />
      </div>
      <div className="chips">
        {EXAMPLES.map((ex) => (
          <button key={ex} className="chip" onClick={() => setQ(ex)}>{ex}</button>
        ))}
      </div>
      {active && (
        <div className="card" style={{ marginTop: 16, color: "var(--fg)" }}>
          <div className="muted" style={{ marginBottom: 10 }}>
            Compris : {intent.category ? `${getCategory(intent.category)?.label}` : "toutes catégories"}
            {intent.quartier ? ` · ${intent.quartier}` : ""}
            {intent.availableNow ? " · disponible maintenant" : ""}
            {intent.hygiene ? " · hygiène vérifiée" : ""}
            {intent.language ? ` · parle ${intent.language}` : ""} — trié par Trust Score
          </div>
          {guides.map((g) => (
            <Link key={g.slug} href={`/admin/${g.slug}`} className="card" style={{ display: "block", marginBottom: 10, textDecoration: "none" }}>
              🏛️ <strong>{g.title}</strong> <span className="arabic muted">{g.darijaTitle}</span>
            </Link>
          ))}
          <div className="grid">
            {results.map((r) => (
              <ProCard key={r.pro.id} pro={r.pro} reasons={r.reasons} />
            ))}
          </div>
          {results.length === 0 && guides.length === 0 && <p className="muted">Aucun résultat — essayez « Lokaly AI » plus bas.</p>}
        </div>
      )}
    </>
  );
}
