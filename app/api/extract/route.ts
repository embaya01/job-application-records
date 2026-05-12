import { NextResponse } from "next/server";
import { z } from "zod";
import { extract } from "@/lib/extract";

export const runtime = "nodejs";
export const maxDuration = 30;

const Body = z.object({ url: z.string().url() });

export async function POST(req: Request) {
  let parsed: z.infer<typeof Body>;
  try {
    const json = await req.json();
    parsed = Body.parse(json);
  } catch (err) {
    return NextResponse.json(
      { error: "Invalid request: expected { url: string }" },
      { status: 400 }
    );
  }

  try {
    const result = await extract(parsed.url);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "extract failed";
    return NextResponse.json(
      {
        detectedBoard: "unknown",
        fields: { url: parsed.url },
        confidence: "none",
        source: "none",
        warnings: [message],
      },
      { status: 200 }
    );
  }
}
