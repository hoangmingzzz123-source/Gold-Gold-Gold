import Comparison from "./GoldExtras";
import Guide, { Item } from "./Guide";
import { useState } from "react";
import { ArrowUpRight, ChevronDown, ChevronRight } from "lucide-react";
import { catalog } from "./data";
import { isRecent, stamp, fmt, money, type Quote } from "./finance";
export function Hero({
  q,
  id,
  select,
  now,
  ttl,
  problem,
  busy,
  edit,
}: {
  q?: Quote;
  id: string;
  select: (id: string) => void;
  now: number;
  ttl: number;
  problem: boolean;
  busy: boolean;
  edit: () => void;
}) {
  const stale = q && !isRecent(q, now, ttl);
  const status = !q
    ? busy
      ? "Đang tải"
      : "Thiếu giá"
    : q.check === "manual"
      ? "Nhập tay"
      : q.check === "archive"
        ? "Bản lưu"
        : problem
          ? "Mất kết nối"
          : q.check === "conflict"
            ? "Lệch giá"
            : stale
              ? "Giá cũ"
              : q.check === "match"
                ? "Đã đối chiếu"
                : q.check === "board"
                  ? "Giờ chung"
                  : "Chưa đối chiếu";
  const source = q?.source || (id === "PQ" ? "phuquygroup.vn" : "www.vang.today");
  return (
    <section className="hero card">
      <div className="marketArt" aria-hidden="true" />
      <div className="row heroTop">
        <div className="selectProduct">
          <select aria-label="Sản phẩm vàng" value={id} onChange={(e) => select(e.target.value)}>
            {catalog.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <ChevronDown />
        </div>
      </div>
      <div className="row">
        <span className={"badge " + (status === "Đã đối chiếu" ? "good" : "")}>
          <i />
          {status}
        </span>
        {q && <span className="time">{stamp(q.asOf)}</span>}
      </div>
      <div className="mainPrice">
        <span>Bán ra · ₫/chỉ</span>
        <strong>{q ? fmt(q.sell) : "—"}</strong>
      </div>
      <div className="subPrices">
        <div>
          Mua vào<b>{q ? money(q.buy) : "—"}</b>
        </div>
        <div>
          Chênh lệch<b>{q ? money(q.sell - q.buy) : "—"}</b>
        </div>
      </div>
      <div className="heroFoot row wrap">
        {q?.check === "manual" ? (
          <button className="link" onClick={edit}>
            Sửa hoặc bỏ giá nhập tay
          </button>
        ) : (
          <a href={"https://" + source + "/"} target="_blank" rel="noreferrer">
            {source} <ArrowUpRight />
          </a>
        )}
        {!q && !busy && (
          <button className="link" onClick={edit}>
            Nhập giá thủ công
          </button>
        )}
        {q?.check === "board" && <span>Giờ của cả bảng</span>}
        {id === "PQ" && q?.check === "match" && <span>· Khớp hai bảng Phú Quý</span>}
      </div>
    </section>
  );
}
export function Board({
  selected,
  rows,
  choose,
  ttl,
  now,
  failed,
  pqFailed,
}: {
  selected: string;
  pqFailed: boolean;
  rows: Quote[];
  choose: (id: string) => void;
  ttl: number;
  now: number;
  failed: boolean;
}) {
  const [filter, set] = useState("Tất cả");
  const list = rows.filter(
    (q) =>
      filter === "Tất cả" ||
      (filter === "Vàng nhẫn"
        ? ["PQ", "SJ9999"].includes(q.id)
        : ["SJL1L10", "DOHNL", "DOHCML", "PQHNVM", "BTSJC", "VIETTINMSJC", "VNGSJC"].includes(
            q.id,
          )),
  );
  return (
    <section className="card board stack">
      <div className="between wrap">
        <h2>
          <Item id={3} /> Bảng giá vàng
        </h2>
        <div className="segment">
          {["Tất cả", "Vàng nhẫn", "Vàng miếng"].map((f) => (
            <button key={f} aria-pressed={filter === f} onClick={() => set(f)}>
              {f}
            </button>
          ))}
        </div>
      </div>
      <Comparison {...{ rows, now, ttl, failed, pqFailed, choose }} />
      <Guide pose="market">
        <b>Bạn định mua hay bán?</b>
        <p>
          Khi mua, xem cột Bán ra. Khi bán, xem cột Mua vào. Chọn một dòng để xem chi tiết theo
          đồng/chỉ.
        </p>
      </Guide>
      <div>
        <div className="priceRow tableHead">
          <span>Sản phẩm</span>
          <span>Mua vào</span>
          <span>Bán ra</span>
          <span>Chênh lệch</span>
          <span>Nguồn · Giờ VN</span>
        </div>
        {list.map((q) => (
          <button
            className="priceRow"
            aria-pressed={selected === q.id}
            key={q.id}
            onClick={() => choose(q.id)}
          >
            <span>
              <Item
                id={
                  ["PQ", "SJ9999"].includes(q.id)
                    ? 0
                    : q.id === "DOJINHTV"
                      ? 2
                      : ["PQHN24NTT", "BT9999NTT"].includes(q.id)
                        ? 3
                        : 1
                }
              />
              {q.name}
              <small className="mobileOnly">
                {stamp(q.asOf)} · {q.source}
                {q.check === "board" ? " · Cả bảng" : ""}
              </small>
            </span>
            <b>{fmt(q.buy)}</b>
            <b>{fmt(q.sell)}</b>
            <span>{fmt(q.sell - q.buy)}</span>
            <span>
              {q.source}
              <small>
                {stamp(q.asOf)}
                {q.check === "board" ? " · Cả bảng" : ""}
              </small>
            </span>
            <ChevronRight />
            {(!isRecent(q, now, ttl) ||
              (q.id === "PQ" && q.check !== "match") ||
              q.check === "archive" ||
              (q.id === "PQ" ? pqFailed : failed)) && (
              <small className="rowFlag">
                {q.check === "conflict"
                  ? "Lệch giá"
                  : q.check === "archive"
                    ? "Bản lưu"
                    : "Kiểm tra lại giá"}
              </small>
            )}
          </button>
        ))}
      </div>
      {!list.length && <p>Chưa có báo giá trong nhóm này.</p>}
      <small>
        Mua vào và bán ra theo góc nhìn của cửa hàng. Giá đồng/lượng được chia 10. Các mã PNJ được
        giữ theo tên trong danh mục Vàng Today.
      </small>
    </section>
  );
}
