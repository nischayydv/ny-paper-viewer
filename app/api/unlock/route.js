import { NextResponse } from "next/server";
import { checkAccessKey, createSessionToken } from "../../../lib/auth";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request" }, { status: 400 });
  }

  const { key } = body || {};

  if (!checkAccessKey(key)) {
    return NextResponse.json({ ok: false, message: "Incorrect key" }, { status: 401 });
  }

  const token = createSessionToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set("qpv_session", token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 6,
    path: "/",
  });
  return res;
}
