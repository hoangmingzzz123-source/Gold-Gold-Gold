import {
  advise,
  stepQty,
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

import { forecast, type Projection } from "./forecast.ts";
import { reference, atLevel, audit } from "./validation.ts";
export type Order = { kind: "gold" | "stock"; code: string; sell: boolean; qty: number };
export type Snapshot = {
  gold?: Quote;
  stock?: StockQuote;
  history: Point[];
  archive?: boolean;
  source?: string;
  historySource?: string;
  checkingHistory?: boolean;
};
type Decision = {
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

function decide(o: Order, data: Snapshot, goal: Goal, ttl: number, now: number): Decision {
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
  const answer = (title: string, next: string, matched = false): Decision => ({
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
          fmt(goal.target) +
          " chỉ, xét " +
          fmt(stepQty(goal)) +
          " chỉ mỗi lượt. " +
          (goal.held === null ? "Chưa nhập số chỉ đã mua." : "Đã mua " + fmt(goal.held) + " chỉ.") +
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
            fmt(goal.target - goal.held) +
            " chỉ trong kế hoạch. Hãy giảm số lượng trước khi xét giá.",
        );
      if (qty !== stepQty(goal))
        return answer(
          "Xem lại số lượng",
          "Kế hoạch xét " +
            fmt(stepQty(goal)) +
            " chỉ mỗi lượt. Hãy chọn đúng số lượng để đối chiếu.",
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
        "Kế hoạch Phú Quý ghi nhận " +
          fmt(goal.held) +
          " chỉ. Cập nhật kế hoạch hoặc giảm số lượng muốn bán.",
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
  // A historical adjusted average is not an executable order-book price.
  const adjusted = stock?.adjusted;
  const comparable = !stock || (Number.isSafeInteger(adjusted) && (adjusted ?? 0) > 0);
  const rawLevel = avg && stock && comparable && adjusted ? (avg * stock.price) / adjusted : avg;
  const level = money(rawLevel ?? 0) + (gold ? "/chỉ" : "/CP");
  if (stock && avg && comparable && adjusted !== stock.price)
    details.push(
      "Mốc quy về giá giao dịch = trung bình điều chỉnh × giá phiên ÷ giá điều chỉnh của cùng phiên. Kiểm tra lại sau sự kiện doanh nghiệp.",
    );
  if (stock) {
    const comparison =
      avg && comparable ? "Trung bình 20 phiên quy về giá giao dịch khoảng " + level + ". " : "";
    const book = "Bảng này không hiển thị " + side + " hay khối lượng chờ khớp.";
    if (!timely) return answer("Chờ phiên có giá mới", comparison + book);
    if (!avg) return answer("Chưa đủ lịch sử", book);
    if (!adjusted || !comparable)
      return answer("Cần giá điều chỉnh", "Thiếu giá điều chỉnh nên chưa thể so sánh hai mức giá.");
    const diff = (adjusted / avg - 1) * 100;
    const title =
      diff === 0
        ? "Bằng trung bình 20 phiên"
        : "Giá " + (diff > 0 ? "cao" : "thấp") + " hơn trung bình " + fmt(Math.abs(diff), 2) + "%";
    details.push(
      "Giá điều chỉnh của phiên là " +
        money(adjusted) +
        "/CP. Độ lệch = (giá điều chỉnh ÷ trung bình 20 phiên − 1) × 100%.",
    );
    return answer(title, comparison + book);
  }
  const condition =
    avg && comparable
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
  if (!timely) return answer("Chờ bảng giá mới", condition);
  if (!avg) return answer("Chưa đủ lịch sử", condition);
  const comparison = price;
  const meets = atLevel(comparison, avg, sell);
  details.push(
    "Giá trên bảng " +
      (comparison === avg ? "bằng" : comparison > avg ? "cao hơn" : "thấp hơn") +
      " mức trung bình. Mức lệch " +
      fmt((comparison / avg - 1) * 100) +
      "%.",
  );
  if (!meets) return answer("Chờ mức giá phù hợp", condition);
  const evidence = audit(
    data.history.filter((p) => p.date < today),
    "gold",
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

export type Suggestion = Decision & { trend: Projection | null; timing: string; defer: boolean };

// A scenario can prompt another check. It cannot approve a purchase, remove
// a budget/holdings constraint, or turn a stale quote into an executable price.
export function evaluate(
  o: Order,
  data: Snapshot,
  goal: Goal,
  ttl: number,
  now: number,
): Suggestion {
  const base = decide(o, data, goal, ttl, now);
  const stock = o.kind === "stock",
    pq = !stock && o.code === "PQ",
    sell = o.sell;
  const trend =
    base.value === undefined ||
    data.archive ||
    data.gold?.check === "archive" ||
    data.gold?.check === "manual"
      ? null
      : forecast(data.history, dayVN(now), stock, sell);
  const check = stock ? "khi có báo giá mới trong phiên" : "khi cửa hàng cập nhật giá";
  const quote = stock ? data.stock?.adjusted : sell ? data.gold?.buy : data.gold?.sell;
  if (data.checkingHistory && base.matched)
    return {
      ...base,
      matched: false,
      trend,
      defer: false,
      title: "Đang kiểm tra xu hướng",
      next: sell
        ? "Giá mua lại đã bù vốn trước phí."
        : "Giá và ngân sách đã đạt ngưỡng cho " + fmt(stepQty(goal)) + " chỉ.",
      timing: "Chờ đối chiếu thêm lịch sử giá trước khi cân nhắc.",
    };
  const betterLater = !!(
    !stock &&
    quote &&
    trend &&
    trend.mae !== null &&
    (sell
      ? trend.direction === "up" && trend.estimate - quote > trend.mae
      : trend.direction === "down" && quote - trend.estimate > trend.mae)
  );
  const defer = !!base.matched && betterLater;
  let timing: string;
  if (data.archive || data.gold?.check === "archive" || data.gold?.check === "manual")
    timing = "Chỉ tính thử. Tải giá niêm yết mới trước khi xét thời điểm.";
  else if (base.value === undefined) timing = "Chưa thể xác định thời điểm. Thử lại " + check + ".";
  else if (stock)
    timing = base.fresh
      ? "Giá trong phiên có thể thay đổi. Có thể đối chiếu lại khi nguồn cập nhật giá đóng cửa."
      : "Đối chiếu ngày và giờ khi có dữ liệu phiên mới. Giá cũ chỉ dùng để tính thử.";
  else if (pq && !sell && goal.held !== null && goal.held >= goal.target)
    timing = "Đã đủ mục tiêu. Không có lượt mua tiếp theo trong kế hoạch.";
  else if (!base.fresh)
    timing = pq
      ? "Chờ hai bảng Phú Quý cùng giá, cùng giờ và còn hạn."
      : "Xác nhận giá riêng của sản phẩm tại cửa hàng trước khi quyết định.";
  else if (defer)
    timing =
      "Nếu chưa cần " +
      (sell ? "bán" : "mua") +
      " ngay, hãy so lại ở lần niêm yết kế tiếp. Kịch bản " +
      (sell ? "tăng" : "giảm") +
      " có thể cho mức giá tốt hơn.";
  else if (base.matched && data.gold) {
    const expires = Math.min(
      data.gold.asOf + ttl * 60000,
      Date.parse(dayVN(now) + "T00:00:00+07:00") + 86400000,
    );
    const deadline =
      dayVN(expires) === dayVN(now)
        ? new Intl.DateTimeFormat("vi-VN", {
            timeZone: "Asia/Ho_Chi_Minh",
            hourCycle: "h23",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }).format(expires)
        : "nửa đêm";
    timing =
      (sell
        ? "Cân nhắc nếu tiền nhận sau phí đạt mục tiêu. "
        : "Cân nhắc " + fmt(stepQty(goal)) + " chỉ nếu còn hàng và đủ tiền sau phí. ") +
      "Kiểm tra lại giá trước " +
      deadline +
      " (giờ Việt Nam).";
  } else if (pq) {
    if (sell)
      timing =
        goal.held !== null && o.qty > goal.held
          ? "Kiểm tra lại lượng đang giữ trước khi tính thời điểm bán."
          : !goal.cost
            ? "Nhập giá vốn để xác định khi nào bán hòa vốn."
            : "Chờ lần niêm yết có giá mua lại đủ bù vốn và phí.";
    else
      timing =
        o.qty !== stepQty(goal)
          ? "Kiểm tra từng lượt " + fmt(stepQty(goal)) + " chỉ theo kế hoạch."
          : goal.held === null || goal.budget === null
            ? "Bổ sung số chỉ đã mua và ngân sách trước khi chọn lúc mua."
            : goal.budget < Math.round((quote ?? 0) * o.qty)
              ? "Chờ giá nằm trong ngân sách và thỏa các ngưỡng mua."
              : "Đối chiếu lại cả giá bán và chênh lệch ở lần niêm yết kế tiếp.";
  } else {
    const threshold = reference(
      data.history.filter((p) => p.date < dayVN(now)),
      dayVN(now),
      stock,
      sell,
    );
    if (!threshold || !quote || !Number.isSafeInteger(quote) || quote < 1)
      timing = "Đợi đủ giá cùng cơ sở so sánh rồi kiểm tra lại " + check + ".";
    else if (!atLevel(quote, threshold, sell))
      timing = "Chờ giá về mốc so sánh ở lần niêm yết kế tiếp.";
    else if (betterLater)
      timing =
        "Giá đã chạm mốc nhưng có thể còn " + (sell ? "tăng" : "giảm") + ". So lại " + check + ".";
    else timing = "Hỏi giá thực tế và phí ở lần niêm yết này trước khi quyết định.";
  }
  return {
    ...base,
    trend,
    timing,
    defer,
    ...(defer
      ? {
          title: "Đạt ngưỡng, nên so lại",
          matched: false,
          next: sell
            ? "Mức mua lại đã bù giá vốn trước phí."
            : "Các điều kiện mua " + fmt(stepQty(goal)) + " chỉ đã đạt trước phí.",
        }
      : {}),
  };
}
