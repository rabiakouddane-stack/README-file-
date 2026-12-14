"use client";

import { useState } from "react";
import type { ReviewAnalysis } from "@/lib/reviewAi.ts";

const SAMPLES = [
  { label: "Avis authentique (Darija)", text: "Ja f sa3a, sla7 lfuite w n9a lblassa mlli sala. Le devis a été respecté.", rating: 5, otp: true },
  { label: "Faux avis promo", text: "MEILLEUR PLOMBIER!!!! appelez 0612345678 promo -50%", rating: 5, otp: false },
  { label: "Attaque concurrent", text: "Arnaque, voleur, n'y allez jamais", rating: 1, otp: false },
];

export default function ReviewLab() {
  const [text, setText] = useState(SAMPLES[0].text);
  const [rating, setRating] = useState(5);
  const [otp, setOtp] = useState(true);
  const [burst, setBurst] = useState(0);
  const [result, setResult] = useState<ReviewAnalysis | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function analyze() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/reviews/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, rating, otpVerified: otp, reviewsSameDevice24h: burst, category: "artisanat" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const verdictClass = result ? `verdict-${result.verdict.split(" ")[0]}` : "";

  return (
    <div className="card">
      <h2>🛡️ Anti-fake : tester un avis</h2>
      <div className="chips">
        {SAMPLES.map((s) => (
          <button
            key={s.label}
            className="chip"
            style={{ borderColor: "var(--line)" }}
            onClick={() => {
              setText(s.text);
              setRating(s.rating);
              setOtp(s.otp);
              setResult(null);
            }}
          >
            {s.label}
          </button>
        ))}
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} style={{ marginTop: 10 }} aria-label="Texte de l'avis" />
      <div className="row" style={{ marginTop: 8 }}>
        <label>Note <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>
        <label><input type="checkbox" checked={otp} onChange={(e) => setOtp(e.target.checked)} /> Prestation confirmée par OTP</label>
        <label>Avis du même appareil (24h) <input type="number" min={0} max={20} value={burst} onChange={(e) => setBurst(Number(e.target.value))} style={{ width: 60 }} /></label>
        <button className="btn" onClick={analyze} disabled={loading || !text.trim()}>{loading ? "Analyse…" : "Analyser"}</button>
      </div>
      {error && <p className="verdict-bloquer">⚠️ {error}</p>}
      {result && (
        <div style={{ marginTop: 14 }}>
          <h3 className={verdictClass}>Verdict : {result.verdict} — risque {result.finalRisk}/100</h3>
          <span className="pill">{result.mode === "claude" ? "Règles + Claude" : "Règles seules (pas de clé API)"}</span>
          <h4>Signaux des règles</h4>
          {result.local.signals.length === 0 ? <p className="muted">Aucun signal suspect.</p> : (
            <ul>{result.local.signals.map((s) => <li key={s.code}>{s.label} (+{s.weight})</li>)}</ul>
          )}
          {result.ai && (
            <>
              <h4>Analyse Claude</h4>
              <p>
                Probabilité de faux : <strong>{Math.round(result.ai.fake_probability * 100)}%</strong> · Sentiment : {result.ai.sentiment} · Langue : {result.ai.language}
              </p>
              <ul>{result.ai.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
              {result.ai.criteria.length > 0 && (
                <p>Critères extraits : {result.ai.criteria.map((c) => <span key={c.name} className={`badge ${c.assessment === "negatif" ? "plan" : ""}`}>{c.name} : {c.assessment}</span>)}</p>
              )}
              <p className="muted">Traduction : {result.ai.french_translation}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
