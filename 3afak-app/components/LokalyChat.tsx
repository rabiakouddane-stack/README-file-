"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getGuide, getPro } from "@/lib/data.ts";
import ProCard from "./ProCard.tsx";

interface Msg {
  role: "user" | "assistant";
  content: string;
  proIds?: string[];
  guideSlugs?: string[];
}

// Reconnaissance vocale du navigateur (Chrome/Android), en arabe marocain par défaut.
type SpeechCtor = new () => {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onend: () => void;
  start: () => void;
};

const SUGGESTIONS = ["3endi fuite d lma daba, chkoun n3eyyet?", "Bghit tbib f Mimosas kay hder Darija", "Kifach ndir auto-entrepreneur?"];

export default function LokalyChat() {
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "Salam! Ana Lokaly 👋 Goul liya ach khassek — plombier, tbib, resto, wla chi démarche (CIN, CNSS…)." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"claude" | "local" | null>(null);
  const [listening, setListening] = useState(false);
  const [speechLang, setSpeechLang] = useState("ar-MA");
  const [speechOk, setSpeechOk] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
    setSpeechOk(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);
  // Fait défiler uniquement la zone du chat (jamais la page), et seulement après un échange.
  useEffect(() => {
    const el = chatRef.current;
    if (el && messages.length > 1) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    const next: Msg[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/lokaly", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // On n'envoie que les 10 derniers échanges (texte), pas le message d'accueil.
        body: JSON.stringify({ messages: next.slice(1).slice(-10).map(({ role, content }) => ({ role, content })) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      setMode(data.mode);
      setMessages([...next, { role: "assistant", content: data.text, proIds: data.proIds, guideSlugs: data.guideSlugs }]);
    } catch (e) {
      setMessages([...next, { role: "assistant", content: `⚠️ ${(e as Error).message}` }]);
    } finally {
      setLoading(false);
    }
  }

  function listen() {
    const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = speechLang;
    rec.interimResults = false;
    rec.onresult = (e) => setInput(e.results[0][0].transcript);
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  }

  return (
    <div className="card">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>🤖 Lokaly AI</h2>
        {mode && (
          <span className="pill">{mode === "claude" ? "Agent Claude + outils 3afak" : "Mode hors-ligne (règles)"}</span>
        )}
      </div>
      <p className="muted">Assistant Darija-natif : il cherche dans les fiches vérifiées, explique le Trust Score et guide les démarches. Il n&apos;invente jamais un professionnel.</p>
      <div className="chat" aria-live="polite" ref={chatRef}>
        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column" }}>
            <div className={`msg ${m.role}`}>{m.content}</div>
            {m.proIds && m.proIds.length > 0 && (
              <div className="grid" style={{ marginTop: 8 }}>
                {m.proIds.slice(0, 3).map((id) => {
                  const p = getPro(id);
                  return p ? <ProCard key={id} pro={p} /> : null;
                })}
              </div>
            )}
            {m.guideSlugs?.map((s) => {
              const g = getGuide(s);
              return g ? (
                <Link key={s} href={`/admin/${s}`} className="btn ghost" style={{ marginTop: 8, alignSelf: "flex-start" }}>
                  🏛️ Ouvrir la fiche « {g.title} »
                </Link>
              ) : null;
            })}
          </div>
        ))}
        {loading && <div className="msg assistant">Lokaly kay9elleb… 🔎</div>}
      </div>
      <div className="chips" style={{ color: "var(--fg)" }}>
        {SUGGESTIONS.map((s) => (
          <button key={s} className="chip" style={{ borderColor: "var(--line)" }} onClick={() => send(s)}>{s}</button>
        ))}
      </div>
      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Kteb wla hder… / Écrivez ou parlez…" aria-label="Message pour Lokaly AI" />
        {speechOk && (
          <>
            <select value={speechLang} onChange={(e) => setSpeechLang(e.target.value)} aria-label="Langue de la voix" style={{ flex: "none", width: 90 }}>
              <option value="ar-MA">Darija</option>
              <option value="fr-FR">Français</option>
            </select>
            <button type="button" className="btn ghost" onClick={listen} disabled={listening} aria-label="Dicter">
              {listening ? "🎙️…" : "🎙️"}
            </button>
          </>
        )}
        <button className="btn" disabled={loading || !input.trim()}>Envoyer</button>
      </form>
    </div>
  );
}
