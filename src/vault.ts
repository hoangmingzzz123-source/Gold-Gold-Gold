import { validate, type Book } from "./ledger.ts";
export const vaultKey = "sv-vault-v1";
export const maxSize = 4_000_000;
const encoder = new TextEncoder();
function base64(a: Uint8Array) {
  let s = "";
  for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192));
  return btoa(s);
}
function decode(s: string) {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
export async function derive(password: string, salt = crypto.getRandomValues(new Uint8Array(16))) {
  if (password.length < 10 || password.length > 256) throw Error("Mật khẩu từ 10 đến 256 ký tự.");
  if (!crypto.subtle) throw Error("Trình duyệt cần hỗ trợ Web Crypto qua HTTPS.");
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveKey",
  ]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  return { key, salt };
}
export type Vault = Awaited<ReturnType<typeof derive>>;
export async function seal(b: Book, v: Vault) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    v.key,
    encoder.encode(JSON.stringify(b)),
  );
  const out = JSON.stringify({
    format: "SV1",
    salt: base64(v.salt),
    iv: base64(iv),
    data: base64(new Uint8Array(data)),
  });
  if (out.length > maxSize) throw Error("Sổ vượt dung lượng 4 MB. Hãy giảm số mốc giá.");
  return out;
}
export async function unseal(raw: string, password: string, today: string) {
  if (raw.length > maxSize) throw Error("Tệp quá lớn.");
  const obj = JSON.parse(raw);
  if (
    obj?.format !== "SV1" ||
    typeof obj.salt !== "string" ||
    typeof obj.iv !== "string" ||
    typeof obj.data !== "string"
  )
    throw Error("Sai định dạng.");
  const salt = decode(obj.salt),
    iv = decode(obj.iv);
  if (salt.length !== 16 || iv.length !== 12) throw Error("Sai định dạng.");
  const vault = await derive(password, salt);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, vault.key, decode(obj.data));
  const book = validate(JSON.parse(new TextDecoder().decode(plain)), today);
  return { book, vault };
}
