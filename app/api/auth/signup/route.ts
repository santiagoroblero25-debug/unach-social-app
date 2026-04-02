import { NextResponse } from "next/server";
import { isUnachEmail } from "@/lib/validation/email";

export async function POST(request: Request) {
  let body: { email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }
  const email = typeof body.email === "string" ? body.email.trim() : "";
  if (!email || !isUnachEmail(email)) {
    return NextResponse.json(
      { ok: false, error: "domain_not_allowed" },
      { status: 403 },
    );
  }
  return NextResponse.json({ ok: true });
}
