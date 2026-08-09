import { NextResponse } from "next/server";
import { verifySessionToken } from "../../../lib/auth";

export async function GET(request) {
  const token = request.cookies.get("qpv_session")?.value;
  const unlocked = verifySessionToken(token);
  return NextResponse.json({ unlocked });
}
