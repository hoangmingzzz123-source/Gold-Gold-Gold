// Run offline, never in CI. Keep the printed pass private. Only ship the verifier.
import { randomInt } from "node:crypto";
import { digest } from "../server/checkout.mjs";
import { giftToken } from "../server/gift.mjs";

const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const group = () => Array.from({ length: 6 }, () => chars[randomInt(chars.length)]).join("");
const code = "SVP-" + Array.from({ length: 5 }, group).join("-");
const token = giftToken(code);
if (!token) throw new Error("Gift format mismatch");
console.log(JSON.stringify({ code, verifier: digest(token) }));
