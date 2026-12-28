import { stepQty, validGoal, type Goal, type Quote } from "./finance.ts";
import { validRule, verified, type AlertRule } from "./pocket.ts";

type BuyWatch = {
  source: "Tích lũy" | "Canh giá";
  limit: number;
  priority: number;
  gap: number;
  ttl: number;
  cap: number | null;
  done: boolean;
};

// A widget gets only price limits. A purchase takes whole VND, rounding half up.
// floor(budget / qty) is the last affordable per-chi quote for 0.5-chi steps.
export function buyWatch(
  goal: Goal | undefined,
  rule: AlertRule | undefined,
  minutes: number,
): BuyWatch | null {
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) return null;
  const ttl = Math.min(30, minutes);
  if (goal) {
    if (!validGoal(goal)) return null;
    const { limit, priority, gap, held, target, budget } = goal;
    const done = held !== null && held >= target;
    const cap =
      done || held === null || budget === null
        ? null
        : Math.min(limit - 1, Math.floor(budget / stepQty(goal)));
    return { source: "Tích lũy", limit, priority, gap, ttl, done, cap };
  }
  if (!rule || rule.direction !== "buy" || !validRule(rule)) return null;
  const { threshold: limit, gap, budget, qty } = rule;
  // For half-integer quantities, the largest price p with round(qty * p) <= budget.
  const cap = budget === 0 ? null : Math.min(limit - 1, Math.floor(budget / qty));
  return { source: "Canh giá", limit, priority: 0, gap, ttl, done: false, cap };
}

export function widgetParameter(w: BuyWatch) {
  if (w.done) return "SV1|done";
  return ["SV1", w.limit, w.priority, w.gap, w.ttl, w.cap ?? "price"].join("|");
}

export function buyMessage(w: BuyWatch, q: Quote | undefined, now: number) {
  if (w.done) return { text: "Đã đủ mục tiêu", ok: false };
  if (!verified(q, now, w.ttl)) return { text: "Chờ giá xác minh", ok: false };
  if (q.sell >= w.limit) return { text: "Chờ giá bán thấp hơn", ok: false };
  if (q.sell - q.buy > w.gap) return { text: "Chờ chênh lệch giảm", ok: false };
  if (w.cap === null) return { text: "Đạt giá mua · Kiểm tra vốn", ok: false };
  if (q.sell > w.cap) return { text: "Chưa đủ ngân sách", ok: false };
  return {
    text: q.sell <= w.priority ? "Cân nhắc mua · Ưu tiên" : "Có thể cân nhắc mua",
    ok: true,
  };
}
