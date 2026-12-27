import { timingSafeEqual } from "node:crypto";
import { digest } from "./checkout.mjs";

// A verifier for one personal, reusable V1 pass. Forks and previews need
// their own verifier. An explicit empty override disables the grant.
const ownerHost = "gold-gold-gold-psi.vercel.app";
const ownerVerifier = "1ca0896548cb6bdda1a98ebcd26d4597b557f3835d1f7b4fc4fe7712ca5ee9df";
export function giftVerifier(host, override) {
  const hash = override ?? (host === ownerHost ? ownerVerifier : "");
  return /^[a-f0-9]{64}$/.test(hash) ? hash : "";
}

export function giftToken(input) {
  if (typeof input !== "string" || input.length > 80) return "";
  const code = input.replace(/[\s-]/g, "").toUpperCase();
  if (!/^SVP[A-HJ-NP-Z2-9]{30}$/.test(code)) return "";
  return "g1." + digest("so-vang:plus:gift:v1:" + code);
}

// Neither the public verifier nor the original gift text is accepted as a cookie.
export function hasGift(token, hash) {
  return (
    !!hash &&
    typeof token === "string" &&
    /^g1\.[a-f0-9]{64}$/.test(token) &&
    timingSafeEqual(Buffer.from(digest(token), "hex"), Buffer.from(hash, "hex"))
  );
}
