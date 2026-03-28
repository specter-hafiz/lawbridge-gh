import { NextResponse } from "next/server";

export const runtime = "nodejs"; // ensure Node runtime for FormData + file handling

type Lang = "en" | "tw" | "gaa";

function assertLang(x: string | null): Lang {
  if (x === "en" || x === "tw" || x === "gaa") return x;
  return "en";
}

export async function POST(req: Request) {
  try {
    const KHAYA_API_KEY = process.env.KHAYA_API_KEY;
    const KHAYA_TRANSCRIBE_URL = process.env.KHAYA_TRANSCRIBE_URL;

    if (!KHAYA_API_KEY || !KHAYA_TRANSCRIBE_URL) {
      return NextResponse.json(
        { error: "Server is missing KHAYA_API_KEY or KHAYA_TRANSCRIBE_URL" },
        { status: 500 },
      );
    }

    const form = await req.formData();
    const audio = form.get("audio");
    const language = assertLang(form.get("language")?.toString() ?? "en");

    if (!audio || !(audio instanceof File)) {
      return NextResponse.json(
        { error: "Missing audio file field: audio" },
        { status: 400 },
      );
    }

    // Forward to Khaya ASR
    // NOTE: You may need to change field names depending on Khaya's API.
    const upstream = new FormData();
    upstream.append("audio", audio, audio.name);
    upstream.append("language", language);

    const resp = await fetch(KHAYA_TRANSCRIBE_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${KHAYA_API_KEY}`,
        // Do NOT set Content-Type manually; fetch will set multipart boundary
      },
      body: upstream,
    });

    const rawText = await resp.text();

    if (!resp.ok) {
      return NextResponse.json(
        {
          error: "Khaya transcription failed",
          status: resp.status,
          details: rawText,
        },
        { status: 502 },
      );
    }

    // Try to parse JSON; if it isn't JSON, return as text
    let parsed: any = null;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }

    // Common possible response shapes:
    // { text: "..." }
    // { transcript: "..." }
    // { data: { text: "..." } }
    const text =
      parsed?.text ??
      parsed?.transcript ??
      parsed?.data?.text ??
      parsed?.data?.transcript ??
      (typeof rawText === "string" ? rawText : "");

    if (!text || typeof text !== "string") {
      return NextResponse.json(
        {
          error: "Khaya response did not include transcript text",
          details: parsed ?? rawText,
        },
        { status: 502 },
      );
    }

    return NextResponse.json({ text }, { status: 200 });
  } catch (e) {
    return NextResponse.json(
      {
        error: "Server error",
        details: e instanceof Error ? e.message : String(e),
      },
      { status: 500 },
    );
  }
}
