import { NextResponse } from "next/server";
import { verifySessionToken } from "../../../../lib/auth";
import imagesData from "../../../../data/images.json";

export async function GET(request, { params }) {
  const token = request.cookies.get("qpv_session")?.value;
  if (!verifySessionToken(token)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const id = params.id;
  const b64 = imagesData[id];
  if (!b64) {
    return new NextResponse("Not found", { status: 404 });
  }

  const buffer = Buffer.from(b64, "base64");
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, no-store, max-age=0",
      "Content-Disposition": "inline",
    },
  });
}
