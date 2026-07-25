import { NextResponse } from "next/server";
import { config } from "@/lib/config";
import { storageHealth } from "@/lib/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const storage = await storageHealth();
  return NextResponse.json({
    ok: true,
    app: "nexo-knowledge-agent",
    storage,
    deepseekConfigured: Boolean(config.deepseek.apiKey),
    timestamp: new Date().toISOString(),
  });
}
