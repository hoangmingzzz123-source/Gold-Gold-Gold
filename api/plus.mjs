import { readFile } from "node:fs/promises";
import seller from "../src/operator.json" with { type: "json" };
import { Fault, orders, price, terms } from "../server/checkout.mjs";
import { giftToken, giftVerifier, hasGift } from "../server/gift.mjs";
import { workbook } from "../server/practice.mjs";

async function service(env) {
  const giftHash = env.PLUS_GIFT_HASH;
  const mode = env.PLUS_MODE ?? (env.PAYOS_API_KEY || env.PLUS_SALES ? "unconfigured" : "demo");
  if (mode === "demo") return { mode, sales: false, giftHash };
  if (
    mode !== "live" ||
    !env.DATABASE_URL ||
    !env.PAYOS_CLIENT_ID ||
    !env.PAYOS_API_KEY ||
    !env.PAYOS_CHECKSUM_KEY ||
    !env.PUBLIC_ORIGIN?.startsWith("https://") ||
    new URL(env.PUBLIC_ORIGIN).origin !== env.PUBLIC_ORIGIN
  )
    throw Error("settings");
  const [{ neon }, { PayOS }] = await Promise.all([
    import("@neondatabase/serverless"),
    import("@payos/node"),
  ]);
  const db = neon(env.DATABASE_URL);
  const gateway = new PayOS({
    clientId: env.PAYOS_CLIENT_ID,
    apiKey: env.PAYOS_API_KEY,
    checksumKey: env.PAYOS_CHECKSUM_KEY,
    timeout: 7000,
    maxRetries: 0,
  });
  const sales =
    env.PLUS_SALES === "approved-v1" &&
    Object.values(seller).every((s) => s.trim()) &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(seller.supportEmail);
  return {
    mode,
    sales,
    giftHash,
    origin: env.PUBLIC_ORIGIN,
    store: orders((sql, args) => db.query(sql, args), gateway, env.PUBLIC_ORIGIN),
  };
}
async function payload(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] ?? ""))
    throw new Fault(415, "Cần JSON.");
  let raw = req.body;
  if (raw === undefined) {
    const chunks = [];
    let size = 0;
    for await (const data of req) {
      size += data.length;
      if (size > 16384) throw new Fault(413, "Quá dung lượng.");
      chunks.push(data);
    }
    raw = Buffer.concat(chunks);
  }
  const str = Buffer.isBuffer(raw)
    ? raw.toString()
    : typeof raw === "string"
      ? raw
      : JSON.stringify(raw);
  if (Buffer.byteLength(str) > 16384) throw new Fault(413, "Quá dung lượng.");
  try {
    const data = JSON.parse(str);
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {}
  throw new Fault(400, "Nội dung không hợp lệ.");
}
export function endpoint(configure) {
  return async function plus(req, res) {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const reply = (code, obj) => {
      res.statusCode = code;
      res.end(JSON.stringify(obj));
    };
    try {
      const { mode, origin, sales, store, giftHash } = await configure();
      const demo = mode === "demo";
      const query = new URL(req.url, "https://localhost").searchParams;
      const op = query.get("op") ?? "state";
      if (
        query.size > 1 ||
        ![
          "state",
          "access",
          "book",
          "trial",
          "gift",
          "create",
          "restore",
          "logout",
          "webhook",
          "sync",
        ].includes(op)
      )
        throw new Fault(400, "Không hỗ trợ yêu cầu.");
      const post = !["state", "access", "book"].includes(op);
      if (req.method !== (post ? "POST" : "GET")) throw new Fault(405, "Sai phương thức.");
      const host = req.headers.host;
      const loopback = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
      const expected = origin || (loopback ? "http" : "https") + "://" + host;
      if (!demo && new URL(expected).host !== host) throw new Fault(403, "Sai địa chỉ cửa hàng.");
      if (op === "webhook") {
        if (demo) throw new Fault(404, "Đang dùng thử.");
        await store.webhook(await payload(req));
        return reply(200, { success: true });
      }
      if (post && req.headers.origin !== expected)
        throw new Fault(403, "Vui lòng mở trang chính thức.");
      const verifier = giftVerifier(host, giftHash);
      const gifts = Boolean(verifier);
      const name = loopback && demo ? "sv-plus-dev" : "__Host-sv-plus";
      const token = req.headers.cookie
        ?.split(/;\s*/)
        .find((p) => p.startsWith(name + "="))
        ?.slice(name.length + 1);
      const cookie = (value) =>
        res.setHeader(
          "Set-Cookie",
          name +
            "=" +
            value +
            "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
            (value ? (value === "open" ? 86400 : 2592000) : 0) +
            (loopback && demo ? "" : "; Secure"),
        );
      const body = post ? await payload(req) : {};
      const activeGift = hasGift(token, verifier);
      const dbToken = !demo && /^[a-f0-9]{64}$/.test(token ?? "") ? token : undefined;
      if (op === "logout") {
        if (dbToken) await store.logout(dbToken);
        cookie("");
        return reply(200, { mode, sales, gifts, price, terms, status: "free" });
      }
      let order = dbToken ? await store.read(dbToken) : undefined;
      if (op === "gift" || activeGift) {
        if (op === "gift") {
          const pass = giftToken(body.gift);
          if (!hasGift(pass, verifier))
            throw new Fault(
              403,
              "Mã quà tặng chưa đúng hoặc đã ngừng hiệu lực. Hãy kiểm tra lại mã.",
            );
          if (order && !["closed", "revoked"].includes(order.status))
            throw new Fault(
              409,
              "Bạn đã có quyền hoặc đơn đang xử lý. Hãy kiểm tra đơn hiện tại trước.",
            );
          if (dbToken) await store.logout(dbToken);
          cookie(pass);
        } else if (!["state", "access", "book", "sync"].includes(op)) {
          throw new Fault(409, "Plus đã mở bằng quà tặng. Không cần thanh toán.");
        }
        order = { status: "gift" };
      } else if (demo) {
        if (op === "trial") cookie("open");
        else if (!["state", "access", "book"].includes(op))
          throw new Fault(403, "Không nhận thanh toán trong bản thử.");
        if (token === "open" || op === "trial") order = { status: "trial" };
      } else {
        if (op === "trial") throw new Fault(403, "Không có phiên thử.");
        if (op === "create" || op === "restore") {
          if (typeof body.key !== "string") throw new Fault(400, "Thiếu mã khôi phục.");
          if (op === "create") {
            if (!sales || body.terms !== terms || body.price !== price || body.accept !== true)
              throw new Fault(
                409,
                "Chưa thể tạo đơn. Hãy tải lại và kiểm tra giá cùng điều khoản.",
              );
            if (!order || order.status === "closed" || order.status === "revoked")
              order = await store.create(body.key);
          } else order = await store.restore(body.key);
          cookie(await store.session(order, dbToken));
        }
        if (op === "sync" || op === "restore") order = await store.reconcile(order);
      }
      const allowed = order?.status === "gift" || (!demo && order?.status === "paid");
      if (op === "access") return reply(200, { full: allowed });
      if (op === "book") {
        if (!allowed) throw new Fault(403, "Hãy mở Plus trước.");
        const buf = await readFile(new URL("../server/so-vang.xlsx", import.meta.url));
        res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        );
        res.setHeader("Content-Disposition", 'attachment; filename="So-Vang-Plus-V1.xlsx"');
        res.statusCode = 200;
        return res.end(buf);
      }
      return reply(200, {
        mode,
        price,
        terms: order?.status === "paid" ? order.terms : terms,
        sales,
        gifts,
        status: order?.status ?? "free",
        code: order?.code,
        checkout: sales && order?.status === "pending" ? order.checkout : undefined,
        paidAt: order?.settled,
        content: allowed
          ? workbook
          : order?.status === "trial"
            ? { paths: workbook.paths, cases: workbook.cases.slice(0, 4) }
            : undefined,
      });
    } catch (e) {
      if (e instanceof Fault) return reply(e.status, { error: e.message });
      return reply(503, {
        error:
          "Chưa kết nối được Sổ Vàng Plus. Giữ mã khôi phục và kiểm tra lại trước khi thanh toán.",
      });
    }
  };
}
export default endpoint(() => service(process.env));
