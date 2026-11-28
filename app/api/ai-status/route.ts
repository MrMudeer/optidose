import { connection } from "next/server";
import { aiModel, aiProvider, isAiConfigured } from "@/lib/ai";

// Reports only whether AI is configured. Never returns the key.
export async function GET() {
  await connection(); // evaluate at request time, not build time
  return Response.json({ configured: isAiConfigured(), provider: aiProvider(), model: aiModel() });
}
