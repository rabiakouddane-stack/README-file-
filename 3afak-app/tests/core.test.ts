import { test } from "node:test";
import assert from "node:assert/strict";
import { trustScore, bestImprovement } from "../lib/trust.ts";
import { parseIntent, searchPros, searchGuides } from "../lib/search.ts";
import { analyzeReviewLocally } from "../lib/fraud.ts";
import { localLokaly } from "../lib/lokaly.ts";

test("Trust Score applique la formule publique 30/25/25/10/10", () => {
  assert.equal(trustScore({ certificats: 100, terrain: 100, avisOtp: 100, reactivite: 100, anciennete: 100 }), 100);
  assert.equal(trustScore({ certificats: 100, terrain: 0, avisOtp: 0, reactivite: 0, anciennete: 0 }), 30);
  assert.equal(trustScore({ certificats: 0, terrain: 0, avisOtp: 0, reactivite: 100, anciennete: 100 }), 20);
});

test("Le coach IA vise la composante au plus fort gain", () => {
  const t = bestImprovement({ certificats: 100, terrain: 0, avisOtp: 90, reactivite: 90, anciennete: 90 });
  assert.equal(t.key, "terrain");
  assert.equal(t.gain, 25);
});

test("La recherche comprend la Darija en arabizi", () => {
  const i = parseIntent("bghit plombier daba f Mimosas");
  assert.equal(i.category, "artisanat");
  assert.equal(i.quartier, "mimosas");
  assert.equal(i.availableNow, true);
  const { results } = searchPros("tbib li kay hder darija");
  assert.ok(results.length > 0);
  assert.ok(results.every((r) => r.pro.category === "sante" && r.pro.languages.includes("Darija")));
});

test("Le filtre hygiène exclut les pros sans badge", () => {
  const { results } = searchPros("resto hygiene");
  assert.deepEqual(results.map((r) => r.pro.id), ["resto-dar-zitoun"]);
});

test("Les fiches admin se trouvent en Darija", () => {
  assert.equal(searchGuides("kifach njedded lakart")[0]?.slug, "renouvellement-cin");
});

test("L'anti-fake bloque la pub sans OTP et laisse passer un avis concret", () => {
  assert.equal(analyzeReviewLocally({ text: "MEILLEUR PLOMBIER!!!! appelez 0612345678", rating: 5, otpVerified: false }).verdict, "bloquer");
  assert.equal(analyzeReviewLocally({ text: "Ja f sa3a, sla7 lfuite w n9a lblassa, devis respecté.", rating: 5, otpVerified: true }).verdict, "publier");
});

test("Lokaly hors-ligne recommande des pros existants", () => {
  const r = localLokaly([{ role: "user", content: "3endi fuite d lma daba" }]);
  assert.equal(r.mode, "local");
  assert.ok(r.proIds.includes("plombier-hamza"));
});
