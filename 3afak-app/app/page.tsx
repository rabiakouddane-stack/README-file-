import Link from "next/link";
import LokalyChat from "@/components/LokalyChat.tsx";
import ProCard from "@/components/ProCard.tsx";
import SearchBox from "@/components/SearchBox.tsx";
import { ADMIN_GUIDES, CATEGORIES, PROS } from "@/lib/data.ts";
import { proScore } from "@/lib/trust.ts";

export default function Home() {
  const top = [...PROS].sort((a, b) => proScore(b) - proScore(a)).slice(0, 4);
  return (
    <main>
      <section className="hero">
        <div className="wrap">
          <div className="palette" aria-hidden>
            {["#3a44ee", "#17175e", "#e3ef9c", "#f1c3a3", "#bfaaf3"].map((c) => <span key={c} style={{ background: c }} />)}
          </div>
          <h1>Trouve. Vérifie. <em>Agis.</em></h1>
          <p className="arabic" style={{ textAlign: "left", direction: "rtl", unicodeBidi: "plaintext" }}>قلب — تأكد — دير</p>
          <p>Des professionnels vérifiés à Kénitra, notés par un Trust Score public — pas par des faux avis.</p>
          <SearchBox />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Catégories</h2>
          <div className="grid">
            {CATEGORIES.map((c) => {
              const n = PROS.filter((p) => p.category === c.id).length;
              return (
                <a key={c.id} href={c.id === "admin" ? "#admin" : `#cat-${c.id}`} className="card cat" style={{ ["--c" as string]: c.color }}>
                  <div className="icon">{c.icon}</div>
                  <div>
                    <strong>{c.label}</strong>
                    <div className="muted" dir="auto">{c.darija}</div>
                    <div className="muted">{c.id === "admin" ? `${ADMIN_GUIDES.length} fiches` : `${n} pros vérifiés`}</div>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section" id="lokaly">
        <div className="wrap">
          <LokalyChat />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Les mieux notés du quartier</h2>
          <p className="muted">Classés uniquement par Trust Score : 30% certificats · 25% terrain · 25% avis OTP · 10% réactivité · 10% ancienneté.</p>
          <div className="grid">
            {top.map((p) => (
              <ProCard key={p.id} pro={p} />
            ))}
          </div>
        </div>
      </section>

      {CATEGORIES.filter((c) => c.id !== "admin").map((c) => (
        <section key={c.id} className="section" id={`cat-${c.id}`} style={{ paddingTop: 0 }}>
          <div className="wrap">
            <h3>{c.icon} {c.label}</h3>
            <div className="grid">
              {PROS.filter((p) => p.category === c.id)
                .sort((a, b) => proScore(b) - proScore(a))
                .map((p) => (
                  <ProCard key={p.id} pro={p} />
                ))}
            </div>
          </div>
        </section>
      ))}

      <section className="section" id="admin">
        <div className="wrap">
          <h2>🏛️ Démarches administratives en Darija</h2>
          <div className="grid">
            {ADMIN_GUIDES.map((g) => (
              <Link key={g.slug} href={`/admin/${g.slug}`} className="card" style={{ textDecoration: "none" }}>
                <strong>{g.title}</strong>
                <div className="arabic muted">{g.darijaTitle}</div>
                <div className="muted">{g.steps.length} étapes · {g.cost}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
