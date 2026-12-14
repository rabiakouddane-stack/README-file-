import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ADMIN_GUIDES, getGuide } from "@/lib/data.ts";

export function generateStaticParams() {
  return ADMIN_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = getGuide((await params).slug);
  return g ? { title: `${g.title} — étapes en Darija | 3afak`, description: `${g.title} : documents, coût, délai et étapes expliquées en Darija.` } : {};
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const g = getGuide((await params).slug);
  if (!g) notFound();

  // HowTo schema.org : la fiche peut être citée par les moteurs de recherche IA.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: g.title,
    inLanguage: ["fr", "ary"],
    supply: g.documents.map((d) => ({ "@type": "HowToSupply", name: d })),
    step: g.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.title, text: s.darija })),
  };

  return (
    <main className="wrap section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Link href="/#admin" className="muted">← Toutes les démarches</Link>
      <div className="card" style={{ marginTop: 12 }}>
        <h1 style={{ fontSize: "1.8rem" }}>{g.title}</h1>
        <p className="arabic" style={{ fontSize: "1.3rem", margin: 0 }}>{g.darijaTitle}</p>
        <p>💰 <strong>Coût :</strong> {g.cost}<br />⏱️ <strong>Délai :</strong> {g.delay}<br />📍 <strong>Où :</strong> {g.where}</p>
        <h2>Documents à préparer</h2>
        <ul>{g.documents.map((d) => <li key={d}>{d}</li>)}</ul>
        <h2>Étapes</h2>
        <ol className="steps">
          {g.steps.map((s) => (
            <li key={s.title}>
              <strong>{s.title}</strong>
              <div className="arabic" style={{ textAlign: "right" }}>{s.darija}</div>
            </li>
          ))}
        </ol>
        <p className="notice">
          Fiche relue le {g.reviewedAt}. Coûts et délais à confirmer sur le site officiel :{" "}
          <a href={g.officialUrl} target="_blank" rel="noreferrer">{g.officialUrl}</a>. Une procédure a changé ? Signalez-le à la communauté.
        </p>
        <Link href="/#lokaly" className="btn">Poser une question à Lokaly AI</Link>
      </div>
    </main>
  );
}
