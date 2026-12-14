import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ScoreDot } from "@/components/ProCard.tsx";
import { PROS, getCategory, getPro } from "@/lib/data.ts";
import { TRUST_LABELS, TRUST_WEIGHTS, bestImprovement, proScore, trustLevel } from "@/lib/trust.ts";
import type { TrustComponents } from "@/lib/types.ts";

export function generateStaticParams() {
  return PROS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const pro = getPro((await params).id);
  if (!pro) return {};
  return {
    title: `${pro.name} — ${pro.specialty} à ${pro.ville} · Trust Score ${proScore(pro)}/100 | 3afak`,
    description: `${pro.specialty} vérifié à ${pro.quartier}, ${pro.ville}. ${pro.badges.join(", ")}.`,
  };
}

export default async function ProPage({ params }: { params: Promise<{ id: string }> }) {
  const pro = getPro((await params).id);
  if (!pro) notFound();
  const score = proScore(pro);
  const lvl = trustLevel(score);
  const cat = getCategory(pro.category);
  const tip = bestImprovement(pro.trust);
  const avg = pro.reviews.reduce((s, r) => s + r.rating, 0) / Math.max(1, pro.reviews.length);
  const wa = `https://wa.me/${pro.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Salam, j'ai trouvé votre fiche sur 3afak.`)}`;

  // Données structurées schema.org : rend la fiche lisible par Google ET par les moteurs IA (GEO).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: pro.name,
    description: pro.specialty,
    telephone: pro.phone,
    address: { "@type": "PostalAddress", addressLocality: pro.ville, streetAddress: pro.quartier, addressCountry: "MA" },
    openingHours: pro.hours,
    knowsLanguage: pro.languages,
    aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: pro.reviews.length },
  };

  return (
    <main className="wrap section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Link href="/" className="muted">← Retour</Link>
      <div className="card" style={{ marginTop: 12 }}>
        <div className="row">
          <ScoreDot score={score} />
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: "1.8rem" }}>{pro.name}</h1>
            <div className="muted">
              {cat?.icon} {pro.specialty} · {pro.quartier}, {pro.ville} · <span className="badge plan">{pro.plan}</span>
            </div>
          </div>
        </div>
        <div style={{ marginTop: 10 }}>
          {pro.badges.map((b) => (
            <span key={b} className="badge">✓ {b}</span>
          ))}
          {pro.lastInspection && <span className="badge">🕵️ Inspecteur Mystère : {pro.lastInspection}</span>}
        </div>
        <div className="row" style={{ marginTop: 14 }}>
          <a className="btn" href={`tel:${pro.phone.replace(/\s/g, "")}`}>📞 Appeler</a>
          <a className="btn wa" href={wa} target="_blank" rel="noreferrer">WhatsApp</a>
          <a className="btn ghost" href={`https://maps.google.com/?q=${encodeURIComponent(`${pro.quartier} ${pro.ville}`)}`} target="_blank" rel="noreferrer">Itinéraire</a>
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h2>Trust Score {score}/100 — {lvl.label}</h2>
        <p className="muted">Formule publique. Un abonnement payant ne modifie jamais ce score.</p>
        {(Object.keys(TRUST_WEIGHTS) as (keyof TrustComponents)[]).map((k) => (
          <div key={k} className="trust-row">
            <span>{TRUST_LABELS[k]} <span className="muted">({TRUST_WEIGHTS[k] * 100}%)</span></span>
            <div className="bar"><span style={{ width: `${pro.trust[k]}%` }} /></div>
            <span>{pro.trust[k]}/100</span>
          </div>
        ))}
        <p className="notice" style={{ marginTop: 12 }}>
          💡 Conseil IA au professionnel : {tip.advice} <strong>(jusqu&apos;à +{tip.gain} points)</strong>
        </p>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h2>Infos pratiques</h2>
        <p>🕒 {pro.hours} {pro.availableNow ? "· 🟢 disponible maintenant" : ""}<br />💰 {pro.priceHint}<br />🗣️ {pro.languages.join(", ")}</p>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h2>Avis vérifiés ({pro.reviews.length}) · {avg.toFixed(1)}/5</h2>
        {pro.reviews.map((r, i) => (
          <div key={i} style={{ borderTop: i ? "1px solid var(--line)" : 0, padding: "10px 0" }}>
            <strong>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</strong> · {r.author} · <span className="muted">{r.date}</span>
            {r.otpVerified && <span className="badge">OTP ✓</span>}
            <div>{r.text}</div>
          </div>
        ))}
        <p className="muted">Chaque avis est lié à une prestation confirmée par SMS OTP, puis filtré par IA. <Link href="/ia">Tester l&apos;anti-fake →</Link></p>
      </div>
    </main>
  );
}
