import { createHash, randomBytes, randomInt } from "node:crypto";
export const price = 19000;
export const terms = "1.1";
export const digest = (value) => createHash("sha256").update(value).digest("hex");
const validKey = /^SV1-[0-9a-f]{48}$/;
export class Fault extends Error {
  constructor(status, reason) {
    super(reason);
    this.status = status;
  }
}
export function orders(query, gateway, origin) {
  const one = async (sql, params) => (await query(sql, params))[0];
  const byKey = (key) => one("select * from sv_orders where recovery_hash=$1", [digest(key)]);
  const read = (token) =>
    token &&
    one(
      "select o.* from sv_orders o join sv_sessions s using(code) where s.digest=$1 and s.expires>now()",
      [digest(token)],
    );
  async function session(order, old) {
    const token = randomBytes(32).toString("hex");
    await query("insert into sv_sessions(digest, code) values($1,$2)", [digest(token), order.code]);
    if (old) await logout(old);
    return token;
  }
  async function logout(token) {
    if (token) await query("delete from sv_sessions where digest=$1", [digest(token)]);
  }
  async function restore(key) {
    const order = validKey.test(key) && (await byKey(key));
    if (!order) throw new Fault(404, "Không tìm thấy mã. Hãy kiểm tra cả tiền tố SV1-.");
    return order;
  }
  async function create(key) {
    if (!validKey.test(key)) throw new Fault(400, "Mã khôi phục không hợp lệ.");
    const code = randomInt(100000000000, 1000000000000);
    const row = await one(
      `insert into sv_orders(code,recovery_hash,edition,amount,terms)
    select $1,$2,'plus-v1',$3,$4 where (select count(*) from sv_orders where placed>now()-interval '1 hour') < 120
    on conflict (recovery_hash) do nothing returning *`,
      [code, digest(key), price, terms],
    );
    if (!row) {
      const existing = await byKey(key);
      if (existing) return existing;
      throw new Fault(429, "Tạm ngừng tạo đơn mới. Hãy thử lại sau.");
    }
    // A timed-out create may have succeeded upstream. Never issue a second link for that key.
    const link = await gateway.paymentRequests.create({
      orderCode: code,
      amount: price,
      description: "SO VANG PLUS",
      items: [{ name: "So Vang Plus V1", quantity: 1, price }],
      returnUrl: origin + "/?plus=return",
      cancelUrl: origin + "/?plus=cancel",
      expiredAt: Math.floor(Date.now() / 1000) + 1800,
    });
    if (
      link.orderCode !== code ||
      link.amount !== price ||
      link.currency !== "VND" ||
      link.status !== "PENDING" ||
      !link.paymentLinkId ||
      new URL(link.checkoutUrl).origin !== "https://pay.payos.vn"
    )
      throw Error("checkout");
    return one(
      `update sv_orders set status='pending', link_id=$2, checkout=$3
      where code=$1 and status='creating' returning *`,
      [code, link.paymentLinkId, link.checkoutUrl],
    );
  }
  async function reconcile(order) {
    if (order?.status !== "pending") return order;
    const info = await gateway.paymentRequests.get(order.link_id);
    if (
      info.id !== order.link_id ||
      info.orderCode !== Number(order.code) ||
      info.amount !== order.amount ||
      order.amount !== price
    )
      throw Error("mismatch");
    if (info.status === "PAID" && info.amountPaid === price && info.amountRemaining === 0) {
      await query(
        "update sv_orders set status='paid', settled=now(), checkout=null where code=$1 and status='pending'",
        [order.code],
      );
    } else if (["EXPIRED", "CANCELLED", "FAILED"].includes(info.status) && info.amountPaid === 0) {
      await query(
        "update sv_orders set status='closed', checkout=null where code=$1 and status='pending'",
        [order.code],
      );
    } else if (info.amountPaid !== 0 || !["PENDING", "PROCESSING"].includes(info.status)) {
      throw new Fault(
        409,
        "Số tiền hoặc trạng thái cần đối soát. Đừng trả thêm. Hãy liên hệ hỗ trợ kèm mã đơn.",
      );
    }
    return one("select * from sv_orders where code=$1", [order.code]);
  }
  async function webhook(body) {
    let event;
    try {
      event = await gateway.webhooks.verify(body);
    } catch {
      throw new Fault(400, "Chữ ký không hợp lệ.");
    }
    if (!event || body.success !== true || body.code !== "00" || event.code !== "00") return;
    const order = await one("select * from sv_orders where code=$1", [event.orderCode]);
    if (!order) return; // signed payOS setup callback or an unrelated order
    if (order.status === "creating") throw new Fault(503, "Chờ khởi tạo đơn.");
    if (
      event.currency !== "VND" ||
      event.amount !== order.amount ||
      event.paymentLinkId !== order.link_id
    )
      throw new Fault(409, "Giao dịch không khớp.");
    const updated = await reconcile(order);
    if (updated.status === "pending") throw new Fault(503, "Chờ đối soát.");
  }
  return { read, session, logout, restore, create, reconcile, webhook };
}
