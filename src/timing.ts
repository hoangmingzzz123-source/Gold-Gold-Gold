import {
  advise,
  dayVN,
  fmt,
  isRecent,
  money,
  stamp,
  trade,
  type Goal,
  type Point,
  type Quote,
} from "./finance.ts";
import { fresh, getGold, getStocks, parseStocks, type StockQuote } from "./market.ts";
import { catalog, offline, official, sample, series, stockSeries, storedBoard } from "./data.ts";

import { reference, atLevel, audit } from "./validation.ts";
export type Order = { kind: "gold" | "stock"; code: string; sell: boolean; qty: number };
export type Snapshot = {
  gold?: Quote;
  stock?: StockQuote;
  history: Point[];
  archive?: boolean;
  source?: string;
  historySource?: string;
};
export type Suggestion = {
  title: string;
  next: string;
  details: string[];
  value?: number;
  source: string;
  when: string;
  fresh: boolean;
  matched?: boolean;
};
export function validOrder(o: Order) {
  if (!Number.isFinite(o.qty) || o.qty <= 0) return false;
  return o.kind === "gold"
    ? catalog.some((q) => q.id === o.code) && Number.isInteger(o.qty * 2) && o.qty <= 10000
    : /^[A-Z0-9]{1,10}$/.test(o.code) && Number.isInteger(o.qty) && o.qty <= 1000000;
}

export async function snapshot(order: Order, ttl: number): Promise<Snapshot> {
  const { code } = order,
    today = offline ? sample().today : dayVN(Date.now());
  if (!validOrder(order)) throw Error("Invalid order");
  if (order.kind === "stock") {
    const [rows, history] = await Promise.all([
      offline ? parseStocks(sample().stocks, [code]) : getStocks([code]),
      stockSeries(code, today).catch(() => []),
    ]);
    return {
      stock: rows[0],
      history,
      archive: offline,
      source: "VNDIRECT",
      historySource: "VNDIRECT",
    };
  }
  if (code === "PQ") {
    return { gold: await official(), history: [], archive: offline };
  }
  const [feed, h] = await Promise.all([
    offline ? storedBoard() : getGold(ttl, code),
    series(code, today).catch(() => null),
  ]);
  const row = feed.rows.find((r) => r.id === code);
  const gold = row
    ? {
        ...row,
        buy: row.buy / 10,
        sell: row.sell / 10,
        source: feed.source,
        check: row.boardTime ? ("board" as const) : ("single" as const),
      }
    : undefined;
  return {
    gold,
    history: h?.data ?? [],
    archive: offline,
    source: feed.source,
    historySource: h?.source,
  };
}

export function evaluate(
  o: Order,
  data: Snapshot,
  goal: Goal,
  ttl: number,
  now: number,
): Suggestion {
  const { sell, qty, code } = o;
  const details: string[] = [];
  const gold = o.kind === "gold";
  const q = gold && data.gold?.id === code ? data.gold : undefined;
  const stock = !gold && data.stock?.code === code ? data.stock : undefined;
  const source = q?.source || data.source || (gold ? "Bảng giá vàng" : "VNDIRECT");
  const price = q ? (sell ? q.buy : q.sell) : stock?.price;
  const at = q?.asOf ?? stock?.asOf;
  const value = price ? Math.round(price * qty) : 0;
  if (
    !validOrder(o) ||
    !price ||
    !Number.isSafeInteger(price) ||
    !at ||
    !Number.isSafeInteger(at) ||
    at <= 0 ||
    at > now ||
    !Number.isSafeInteger(value) ||
    value <= 0 ||
    (q && !trade(q, qty, "chi", 0))
  ) {
    return {
      title: "Chưa đủ dữ liệu",
      next: gold
        ? "Chưa có cặp giá hợp lệ. Hãy kiểm tra bảng giá trước khi giao dịch."
        : "Kiểm tra mã cổ phiếu hoặc thử lại khi nguồn có dữ liệu.",
      source,
      when: "",
      details: [
        "Không thể xác nhận đơn giá và thời điểm cho lựa chọn này. Không dùng giá của sản phẩm hoặc mã khác để thay thế.",
      ],
      fresh: false,
    };
  }
  const when = stock && !stock.time ? stock.date : stamp(at);
  const timely =
    !data.archive &&
    (q
      ? isRecent(q, now, ttl) && (code === "PQ" ? q.check === "match" : q.check === "single")
      : !!stock?.time && dayVN(at) === dayVN(now) && fresh(at, Math.min(15, ttl), now));
  const answer = (title: string, next: string, matched = false): Suggestion => ({
    title,
    next,
    details,
    source,
    when,
    value,
    fresh: timely,
    matched: timely && matched,
  });
  details.push(
    q
      ? sell
        ? "Bạn bán theo giá cửa hàng mua vào."
        : "Bạn mua theo giá cửa hàng bán ra."
      : "Giá theo phiên VNDIRECT, không phải giá chắc chắn khớp lệnh.",
  );
  details.push(
    fmt(qty) +
      (q ? " chỉ" : " cổ phiếu") +
      " × " +
      money(price) +
      " = " +
      money(value) +
      " trước thuế và phí.",
  );
  if (q) {
    const costs = trade(q, qty, "chi", 0)!;
    details.push("Cửa hàng mua vào " + money(q.buy) + "/chỉ, bán ra " + money(q.sell) + "/chỉ.");
    details.push(
      "Chênh " +
        money(q.sell - q.buy) +
        "/chỉ. Mua rồi bán ngay " +
        fmt(qty) +
        " chỉ sẽ mất " +
        money(costs.loss) +
        " nếu giá không đổi.",
    );
    if (q.check === "board")
      details.push("Nguồn chỉ cung cấp giờ chung của bảng, không có giờ riêng cho sản phẩm.");
  }
  if (!timely) {
    const horizon = gold ? ttl : Math.min(15, ttl);
    const reason = data.archive
      ? "Đây là bản lưu."
      : stock && !stock.time
        ? "Nguồn chưa cung cấp giờ báo giá."
        : dayVN(at) !== dayVN(now)
          ? "Báo giá không thuộc hôm nay theo giờ Việt Nam."
          : !fresh(at, horizon, now)
            ? "Báo giá đã hết hạn " + horizon + " phút."
            : "Chưa xác nhận được báo giá riêng của sản phẩm.";
    details.push(reason + " Tổng tiền chỉ để minh họa.");
  }
  if (q && code === "PQ") {
    const cross = q.check === "match";
    details.push(
      cross
        ? "Hai bảng niêm yết của Phú Quý khớp giá và giờ. Đây là hai trang cùng hãng."
        : "Hai bảng Phú Quý chưa xác nhận cùng giá và giờ niêm yết.",
    );
    if (!sell) {
      const limit =
        "Chỉ xét mua khi giá bán dưới " +
        money(goal.limit) +
        "/chỉ và chênh lệch không quá " +
        money(goal.gap) +
        "/chỉ.";
      details.push(limit + " Ưu tiên từ " + money(goal.priority) + "/chỉ trở xuống.");
      details.push(
        "Mục tiêu " +
          goal.target +
          " chỉ, xét 1 chỉ mỗi lượt. " +
          (goal.held === null ? "Chưa nhập số chỉ đã mua." : "Đã mua " + goal.held + " chỉ.") +
          " " +
          (goal.budget === null
            ? "Chưa nhập ngân sách còn lại."
            : "Ngân sách còn " + money(goal.budget) + "."),
      );
      if (goal.budget !== null)
        details.push(
          value > goal.budget
            ? "Thiếu " + money(value - goal.budget) + " cho số lượng đã chọn."
            : "Sau khi mua số lượng đã chọn còn " + money(goal.budget - value) + " trước phí.",
        );
      const plan = advise(q, goal, now, ttl, !!data.archive);
      if (goal.held !== null && goal.held >= goal.target) return answer(plan.title, plan.detail);
      if (!timely || !cross)
        return answer(
          q.check === "conflict" ? "Chờ hai bảng khớp giá" : "Chờ báo giá mới",
          "Kiểm tra lại khi Phú Quý cập nhật. " + limit,
        );
      if (goal.held !== null && qty > goal.target - goal.held)
        return answer(
          "Vượt mục tiêu tích lũy",
          "Bạn còn " +
            (goal.target - goal.held) +
            " chỉ trong kế hoạch. Hãy giảm số lượng trước khi xét giá.",
        );
      if (qty !== 1)
        return answer(
          "Xem lại số lượng",
          "Kế hoạch xét 1 chỉ mỗi lượt. Hãy kiểm tra lại với 1 chỉ để so đúng ngân sách và ngưỡng giá.",
        );
      if (!plan.ok)
        return answer(
          plan.title,
          plan.title === "Chưa đạt điều kiện" ? plan.detail + " " + limit : plan.detail,
        );
      return answer(plan.title, plan.detail, true);
    }
    if (goal.held !== null && qty > goal.held)
      return answer(
        "Kiểm tra số vàng đang có",
        "Sổ chỉ ghi nhận " + goal.held + " chỉ. Cập nhật sổ hoặc giảm số lượng muốn bán.",
      );
    const cost = goal.cost && goal.held ? goal.cost / goal.held : null;
    if (cost)
      details.push(
        "Giá vốn bình quân " +
          money(cost) +
          "/chỉ. Lãi/lỗ tạm tính cho số chỉ đã chọn là " +
          money(value - cost * qty) +
          " trước phí bán.",
      );
    if (!timely || !cross)
      return answer(
        "Chờ xác nhận giá mua lại",
        cost
          ? "Kiểm tra khi cửa hàng cập nhật giá mua vào. Mốc hòa vốn trước phí bán là " +
              money(Math.ceil(cost)) +
              "/chỉ."
          : "Kiểm tra giá mua vào mới của Phú Quý rồi so với giá vốn và phí bán.",
      );
    if (!cost)
      return answer(
        "Cần biết giá vốn",
        "Nhập số chỉ đang giữ và tổng vốn trong kế hoạch để tính mốc hòa vốn khi bán.",
      );
    return price < cost
      ? answer(
          "Chưa hòa vốn",
          "Nếu muốn bảo toàn vốn, chờ giá mua lại đạt ít nhất " +
            money(Math.ceil(cost)) +
            "/chỉ cộng phí bán mỗi chỉ.",
        )
      : answer(
          "Đã đạt giá vốn trước phí",
          "Kiểm tra phí bán và mục tiêu lợi nhuận trước khi quyết định. Đây chưa phải tín hiệu giá đã đạt đỉnh.",
          true,
        );
  }
  const count = gold ? 7 : 20;
  const today = dayVN(now);
  const history = data.history.filter((p) => p.date < today).slice(-count);
  const avg = reference(history, today, !gold, sell);
  const side = gold ? (sell ? "giá mua vào" : "giá bán ra") : sell ? "giá chờ mua" : "giá chờ bán";
  const period = gold ? "7 ngày" : "20 phiên";
  const localDate = (d: string) => d.split("-").reverse().join("/");
  if (avg) {
    details.push(
      (gold ? "Trung bình " + side : "Trung bình giá đóng cửa điều chỉnh") +
        " trong " +
        period +
        " từ " +
        localDate(history[0].date) +
        " đến " +
        localDate(history[count - 1].date) +
        " là khoảng " +
        money(avg) +
        ". Nguồn " +
        (data.historySource ?? source) +
        ".",
    );
    details.push("Mức này là mốc so sánh quá khứ, không phải dự báo giá.");
    if (stock)
      details.push(
        "Giá điều chỉnh có thể khác giá giao dịch do cổ tức hoặc quyền mua. Mốc trung bình có thể không trùng bước giá. Kiểm tra sổ lệnh và sự kiện doanh nghiệp.",
      );
  } else details.push("Chưa đủ lịch sử gần đây để so với trung bình " + period + ".");
  const level = money(avg ?? 0) + (gold ? "/chỉ" : "/CP");
  const condition = avg
    ? "Kiểm tra lại khi " +
      side +
      (sell ? " bằng hoặc cao hơn " : " bằng hoặc thấp hơn ") +
      "trung bình " +
      period +
      " (khoảng " +
      level +
      ")."
    : "Kiểm tra " + side + " và chi phí thực tế trước khi giao dịch.";
  if (q?.check === "board" && isRecent(q, now, ttl) && !data.archive)
    return answer("Đối chiếu tại cửa hàng", condition);
  if (!timely) return answer(gold ? "Chờ bảng giá mới" : "Chờ phiên có giá mới", condition);
  if (!avg) return answer("Chưa đủ lịch sử", condition);
  if (stock?.adjusted === null) {
    details.push(
      "Nguồn thiếu giá điều chỉnh tại mốc hiện tại. Không so trực tiếp giá gốc với lịch sử điều chỉnh.",
    );
    return answer("Cần giá điều chỉnh", "Chờ nguồn bổ sung giá điều chỉnh và đối chiếu sổ lệnh.");
  }
  const comparison = stock?.adjusted ?? price;
  const meets = atLevel(comparison, avg, sell);
  details.push(
    (gold ? "Giá trên bảng " : "Giá điều chỉnh " + money(comparison) + "/CP ") +
      (comparison === avg ? "bằng" : comparison > avg ? "cao hơn" : "thấp hơn") +
      " mức trung bình. Mức lệch " +
      fmt((comparison / avg - 1) * 100) +
      "%.",
  );
  if (!meets) return answer("Chờ mức giá phù hợp", condition);
  const evidence = audit(
    data.history.filter((p) => p.date < today),
    gold ? "gold" : "stock",
    sell,
  );
  const caution = !evidence?.enough
    ? "Còn ít mẫu để đánh giá."
    : evidence.caution
      ? "Kiểm tra lịch sử chưa cho thấy lợi thế rõ."
      : "Kiểm tra phí và rủi ro trước khi quyết định.";
  return answer(
    "Giá bảng đã đạt mốc",
    "Đối chiếu " +
      side +
      " thực tế với trung bình " +
      period +
      " (khoảng " +
      level +
      "). " +
      caution,
  );
}
