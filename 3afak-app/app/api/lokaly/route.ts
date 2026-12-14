import { NextResponse } from "next/server";
import { z } from "zod";
import { askLokaly } from "@/lib/lokaly.ts";

const Body = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(2000) }))
    .min(1)
    .max(20),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  try {
    return NextResponse.json(await askLokaly(parsed.data.messages));
  } catch (err) {
    console.error("Lokaly AI error", err);
    return NextResponse.json({ error: "Lokaly AI est momentanément indisponible." }, { status: 502 });
  }
}
