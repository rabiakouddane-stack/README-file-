import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "3afak — Trouve. Vérifie. Agis.",
  description: "La plateforme marocaine de confiance pour trouver et vérifier un professionnel. Trust Score public, avis OTP, Lokaly AI en Darija.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#3a44ee", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <header className="top">
          <div className="wrap">
            <Link href="/" className="logo" aria-label="3afak, accueil">
              <img src="/icon.svg" alt="" width={34} height={34} />
              <span><b>3</b>afak</span>
            </Link>
            <nav className="nav">
              <Link href="/#lokaly">Lokaly AI</Link>
              <Link href="/#admin">Démarches</Link>
              <Link href="/ia">Labo IA</Link>
            </nav>
          </div>
        </header>
        {children}
        <footer>
          <div className="wrap">
            Prototype 3afak · Kénitra (Mimosas) · Données de démonstration, professionnels fictifs.
            Le Trust Score ne s&apos;achète pas : le classement organique ne dépend jamais d&apos;un abonnement.
          </div>
        </footer>
      </body>
    </html>
  );
}
