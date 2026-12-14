import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeReview } from "@/lib/reviewAi.ts";

const Body = z.object({
  text: z.string().min(1).max(3000),
  rating: z.number().int().min(1).max(5),
  otpVerified: z.boolean(),
  category: z.string().max(40).optional(),
  reviewsSameDevice24h: z.number().int().min(0).max(100).optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  try {
    return NextResponse.json(await analyzeReview(parsed.data));
  } catch (err) {
    console.error("Review analysis error", err);
    return NextResponse.json({ error: "Analyse indisponible." }, { status: 502 });
  }
}
