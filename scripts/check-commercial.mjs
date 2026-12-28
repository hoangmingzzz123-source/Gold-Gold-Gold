// Internal preflight only. Never include private evidence, agreements or personal data in the build.
import { readFileSync } from "node:fs";
const identity = JSON.parse(readFileSync(new URL("../src/operator.json", import.meta.url), "utf8"));
const profile = process.argv[2] ?? "academy";
if (!["academy", "market"].includes(profile)) throw Error("Chọn academy hoặc market");
const common = [
  "registration",
  "consumerTerms",
  "privacy",
  "security",
  "support",
  "contentRights",
  "ecommerce",
  "billingTax",
  "hosting",
];
const topics =
  profile === "academy"
    ? common
    : [
        ...common,
        "feedLicenses",
        "dataServices",
        "stocks",
        "gold",
        "pwaStorage",
        "localImport",
        "widget",
        "practice",
      ];
const proof = process.env.SOVANG_REVIEW_FILE
  ? JSON.parse(readFileSync(process.env.SOVANG_REVIEW_FILE, "utf8"))
  : {};
const now = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
const validDate = (d) =>
  typeof d === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d;
const missing = [];
for (const key of [
  "operator",
  "supportEmail",
  "address",
  "registration",
  "phone",
  "logRetention",
  ...(profile === "market" ? ["orderRetention", "refundPolicy"] : []),
]) {
  if (
    !identity[key]?.trim() ||
    (key === "supportEmail" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(identity[key]))
  )
    missing.push("operator.json · " + key);
}
for (const field of topics) {
  const check = proof[profile]?.[field];
  if (
    !check ||
    !["verified", "not-applicable"].includes(check.status) ||
    typeof check.reference !== "string" ||
    !check.reference.trim() ||
    !validDate(check.reviewed) ||
    check.reviewed > now ||
    !validDate(check.recheck) ||
    check.recheck <= now
  )
    missing.push(field);
}
if (missing.length) {
  console.error(
    "Bảng kiểm nội bộ còn thiếu hoặc đến hạn rà soát (" + profile + ")\n" + missing.join("\n"),
  );
  process.exitCode = 1;
} else console.log("Đủ trường tham chiếu. Phải thẩm định hồ sơ gốc và duyệt riêng trước khi bán.");
