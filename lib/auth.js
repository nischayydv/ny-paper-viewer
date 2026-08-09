import crypto from "crypto";

const SECRET = process.env.SESSION_SECRET || "change-this-secret-in-vercel-env";
const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 6; // 6 hours

function b64url(input) {
  return Buffer.from(input).toString("base64url");
}

export function createSessionToken() {
  const payload = JSON.stringify({ exp: Date.now() + SESSION_MAX_AGE_MS });
  const payloadB64 = b64url(payload);
  const sig = crypto.createHmac("sha256", SECRET).update(payloadB64).digest("base64url");
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return false;
  const [payloadB64, sig] = token.split(".");
  if (!payloadB64 || !sig) return false;

  const expectedSig = crypto.createHmac("sha256", SECRET).update(payloadB64).digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString());
    return typeof payload.exp === "number" && payload.exp > Date.now();
  } catch {
    return false;
  }
}

export function checkAccessKey(inputKey) {
  const correctKey = process.env.ACCESS_KEY || "NISCHAY";
  if (!inputKey || typeof inputKey !== "string") return false;

  const a = Buffer.from(inputKey.trim().toUpperCase());
  const b = Buffer.from(correctKey.trim().toUpperCase());
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
