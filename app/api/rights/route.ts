import { NextResponse } from "next/server";
import { retrieveDocs } from "../../../lib/legalContext";
import { buildGroundedResponse } from "../../../lib/responseBuilder";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { message?: string };
    const message = (body.message ?? "").trim();

    if (!message) {
      return NextResponse.json({ error: "Missing message" }, { status: 400 });
    }

    // “Retrieval” (keyword routing)
    const docs = retrieveDocs(message, 3);

    // “Generation” (deterministic grounded template)
    const response = buildGroundedResponse(message, docs);

    return NextResponse.json(response, { status: 200 });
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
