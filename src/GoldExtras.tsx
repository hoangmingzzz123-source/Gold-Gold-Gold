import { useState } from "react";
import { fmt, money, stamp, type Quote } from "./finance";
import { bars, rings, comparePrices, goldFlow, lotBalance } from "./insights";
import { type Lot } from "./ledger";

export default function Comparison({
  rows,
  now,
  ttl,
  failed,
  pqFailed,
  choose,
}: {
  rows: Quote[];
  now: number;
  ttl: number;
  failed: boolean;
  pqFailed: boolean;
  choose: (id: string) => void;
}) {
  const [ring, group] = useState(true),
    [buying, side] = useState(true);
  const list = comparePrices(rows, ring ? rings : bars, buying, now, ttl, failed, pqFailed);
  const price = (q: Quote) => (buying ? q.sell : q.buy);
  return (
    <details className="svPanel">
      <summary>So giá giữa các thương hiệu</summary>
      <div className="stack">
        <div className="between wrap">
          <div className="segment">
            {["Nhẫn", "Vàng miếng"].map((s, i) => (
              <button key={s} aria-pressed={ring === (i === 0)} onClick={() => group(!i)}>
                {s}
              </button>
            ))}
          </div>
          <div className="segment">
            {["So giá mua", "So giá bán"].map((s, i) => (
              <button key={s} aria-pressed={buying === (i === 0)} onClick={() => side(!i)}>
                {s}
              </button>
            ))}
          </div>
        </div>
        {list.length < 2 ? (
          <p>
            Chưa đủ hai báo giá cùng nhóm, còn hạn và cách nhau tối đa 10 phút. Hãy xem giờ từng
            dòng bên dưới.
          </p>
        ) : (
          <>
            <b>
              {buying ? "Bạn mua · Giá tiệm bán từ " : "Bạn bán · Giá tiệm mua cao nhất "}
              {money(price(list[0]))}/chỉ
            </b>
            {list.map((q) => (
              <button className="svLine" key={q.id} onClick={() => choose(q.id)}>
                <span>
                  {q.name}
                  <small>
                    {stamp(q.asOf)} · {q.source}
                  </small>
                </span>
                <span>
                  {money(price(q))}
                  <small>
                    {price(q) === price(list[0])
                      ? "Mốc so sánh"
                      : (buying ? "+" : "−") + money(Math.abs(price(q) - price(list[0])))}
                  </small>
                </span>
              </button>
            ))}
          </>
        )}
        <small>
          So theo đồng/chỉ. Loại giá nhập tay, lỗi nguồn, giờ chung của bảng và nhẫn Phú Quý chưa
          đối chiếu. Khác thương hiệu có thể khác nơi thu mua, điều kiện, phí và tồn kho.
        </small>
      </div>
    </details>
  );
}
export function History({ lots, today }: { lots: Lot[]; today: string }) {
  const months = goldFlow(lots, today);
  const max = Math.max(1, ...months.flatMap((m) => [m.paid, m.collected]));
  return (
    <details className="svPanel">
      <summary>Vàng · 6 tháng gần đây</summary>
      <div className="stack">
        <small>
          Thanh tím là tiền mua gồm phí, thanh xanh là tiền thu sau phí. Lãi đã chốt tính theo giá
          vốn từng lô bán.
        </small>
        {months.map((m) => (
          <div key={m.key} className="svFlow">
            <div className="between wrap">
              <b>
                {m.key.slice(5)}/{m.key.slice(0, 4)}
              </b>
              <span>{m.bought || m.sold ? "Đã chốt " + money(m.realized) : "Không phát sinh"}</span>
            </div>
            {!!(m.bought || m.sold) && (
              <>
                <small>
                  Mua {fmt(m.bought)} chỉ · {money(m.paid)}
                </small>
                <meter min={0} max={max} value={m.paid} aria-label="Tiền mua" />
                <small>
                  Bán {fmt(m.sold)} chỉ · {money(m.collected)}
                </small>
                <meter min={0} max={max} value={m.collected} aria-label="Thu ròng" />
              </>
            )}
          </div>
        ))}
      </div>
    </details>
  );
}
export function BreakEven({ lot, fee, bid }: { lot: Lot; fee: number; bid?: number }) {
  const floor = lotBalance(lot, fee);
  return (
    <small>
      Hòa vốn từ {money(floor)}/{lot.asset === "gold" ? "chỉ" : "CP"} ·{" "}
      {bid === undefined
        ? "chưa có phí bán, tạm tính 0 ₫"
        : (bid >= floor ? "đã đạt" : "còn thiếu " + money(floor - bid) + " mỗi đơn vị") +
          " với phí bán " +
          money(fee)}
    </small>
  );
}
