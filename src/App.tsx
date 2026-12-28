import Welcome, { Appearance, useTheme } from "./Welcome";
import { Portrait, Item } from "./Guide";
import type { Seed } from "./Book";
import Today, { routes } from "./Today";
import Quick from "./Quick";
import { Hero, Board } from "./GoldBoard";
import { Modal, Manual, Config } from "./Dialogs";
import { lazy, Suspense, useEffect, useState } from "react";
import { Clock3, Info, Crown, RefreshCw, Settings2, ExternalLink } from "lucide-react";
import { CalculatorPanel, PlanSummary, Portfolio, GoalEditor } from "./Planner";
import { getGold, type GoldFeed } from "./market";
import { dayVN, initial, isRecent, money, fmt, stepQty, type Goal, type Quote } from "./finance";
import { official, offline, sample, storedBoard } from "./data";
import Learn from "./Learn";
import Policy from "./Policy";
import { currentLocal, goalKey, ttlKey, legacyKey } from "./privacy";
import Stocks from "./Stocks";
import Chart from "./Chart";

const Plus = import.meta.env.MODE === "academy" ? () => null : lazy(() => import("./Plus"));
const Ledger = import.meta.env.MODE === "academy" ? () => null : lazy(() => import("./Book"));
const nav = [
  ["Giá vàng", 1],
  ["Tích lũy", 5],
  ["Cổ phiếu", 11],
  ["Kiến thức", 7],
  ["Gợi ý", 15],
] as const;
export default function App() {
  const theme = useTheme();
  const [tour, guide] = useState(false);
  const [visit, enter] = useState<{ seed?: Seed; version: number }>(() => ({
    version: location.hash === "#so" ? 1 : 0,
  }));
  const [page, go] = useState(() =>
    !offline && routes.includes(location.hash)
      ? 7
      : location.hash === "#so"
        ? 6
        : !offline &&
            (["#gift", "#plus"].includes(location.hash) ||
              new URLSearchParams(location.search).has("plus"))
          ? 5
          : location.hash === "#manga"
            ? 3
            : 4,
  );
  const [stockCode, setStockCode] = useState("");
  const showBoard = page === 0 || page === 1;
  const [watch, monitor] = useState(false);
  const [inCatRoom, setCatRoom] = useState(() => location.hash === "#meo-than-tai");
  const livePanel = (page === 7 && !inCatRoom) || watch;
  const [id, pick] = useState("PQ");
  const [now, tick] = useState(Date.now);
  const [modal, show] = useState<"" | "goal" | "config" | "manual">("");
  const [stored] = useState(currentLocal);
  const [remember, keep] = useState(!!stored?.goal);
  const [hasGoal, setHasGoal] = useState(!!stored?.goal);
  const [goal, update] = useState<Goal>(stored?.goal ?? initial);
  const [ttl, limit] = useState(Math.min(stored?.ttl ?? 30, 30));
  const [keepTTL, setKeepTTL] = useState(!!stored?.ttl);
  const [manual, setManual] = useState<Record<string, Quote | undefined>>({});
  const [pq, setPQ] = useState<Quote>();
  const [board, setBoard] = useState<GoldFeed>();
  const [retry, refresh] = useState(0);
  const reload = () => {
    wait(true);
    load(true);
    refresh((n) => n + 1);
  };
  const [pending, wait] = useState(true);
  const [loading, load] = useState(true);
  const [error, fail] = useState(false);
  const [boardError, report] = useState(false);
  const [notice, notify] = useState("");
  const today = offline ? sample().today : dayVN(now);
  const actual = page === 1 ? "PQ" : id;
  useEffect(() => {
    try {
      localStorage.removeItem(legacyKey);
    } catch {}
    const sync = (e: StorageEvent) => {
      if (e.key === goalKey || e.key === null) {
        const data = currentLocal();
        if (e.key === null || e.oldValue !== null || data?.goal) {
          keep(!!data?.goal);
          setHasGoal(!!data?.goal);
          update(data?.goal ?? initial);
          show((open) => (open === "goal" ? "" : open));
        }
      }
      if (e.key === ttlKey || e.key === null) {
        const data = currentLocal();
        setKeepTTL(!!data?.ttl);
        limit(Math.min(data?.ttl ?? 30, 30));
        show((open) => (open === "config" ? "" : open));
      }
    };
    window.addEventListener("storage", sync);
    const tickNow = () => tick(Date.now());
    const timer = setInterval(tickNow, 5000);
    window.addEventListener("focus", tickNow);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", tickNow);
      window.removeEventListener("storage", sync);
    };
  }, []);
  useEffect(() => {
    if (!showBoard && !livePanel) return;
    let stop = false,
      fetching = false,
      generation = 0;
    const disconnect = () => {
      if (!offline) {
        generation++;
        fetching = false;
        wait(false);
        load(false);
        fail(true);
        report(true);
        setPQ(undefined);
      }
    };
    const run = () => {
      if (fetching || document.hidden) return;
      const request = ++generation;
      const current = () => !stop && request === generation;
      fetching = true;
      wait(true);
      load(true);
      const main = official()
        .then((q) => {
          if (current()) {
            setPQ(q);
            fail(false);
            tick(Date.now());
          }
        })
        .catch(() => {
          if (current()) fail(true);
        })
        .finally(() => {
          if (current()) wait(false);
        });
      if (!showBoard) {
        void main.finally(() => {
          if (current()) fetching = false;
        });
        load(false);
        return;
      }
      const other = (offline ? Promise.resolve().then(storedBoard) : getGold(ttl))
        .then((v) => {
          if (current()) {
            setBoard(v);
            report(false);
            tick(Date.now());
          }
        })
        .catch(() => {
          if (current()) report(true);
        })
        .finally(() => {
          if (current()) load(false);
        });
      void Promise.allSettled([main, other]).then(() => {
        if (current()) fetching = false;
      });
    };
    document.addEventListener("visibilitychange", run);
    window.addEventListener("online", run);
    window.addEventListener("offline", disconnect);
    const start = setTimeout(run, 0),
      timer = setInterval(() => {
        if (!document.hidden) run();
      }, 300000);
    return () => {
      stop = true;
      document.removeEventListener("visibilitychange", run);
      window.removeEventListener("online", run);
      window.removeEventListener("offline", disconnect);
      clearInterval(timer);
      clearTimeout(start);
    };
  }, [retry, ttl, today, showBoard, livePanel]);
  const rows: Quote[] = [
    ...(pq ? [pq] : []),
    ...(board?.rows ?? []).map((r) => ({
      ...r,
      buy: r.buy / 10,
      sell: r.sell / 10,
      source: board!.source,
      check: offline
        ? ("archive" as const)
        : r.boardTime
          ? ("board" as const)
          : ("single" as const),
    })),
  ];
  const quote = manual[actual] ?? rows.find((r) => r.id === actual);
  const problem = actual === "PQ" ? error : boardError;
  useEffect(() => {
    const openReader = () => {
      setCatRoom(location.hash === "#meo-than-tai");
      if (!offline && routes.includes(location.hash)) {
        go(7);
        window.scrollTo(0, 0);
        return;
      }
      if (location.hash === "#goi-y" || !location.hash) {
        go(4);
        window.scrollTo(0, 0);
        return;
      }
      if (location.hash === "#so") {
        enter((v) => ({ version: v.version + 1 }));
        go(6);
        window.scrollTo(0, 0);
        return;
      }
      if (location.hash === "#manga" || (!offline && ["#gift", "#plus"].includes(location.hash))) {
        go(["#gift", "#plus"].includes(location.hash) ? 5 : 3);
        window.scrollTo(0, 0);
      }
    };
    window.addEventListener("hashchange", openReader);
    return () => window.removeEventListener("hashchange", openReader);
  }, []);
  const jump = (n: number) => {
    if (n === 7) {
      if (location.hash !== routes[0]) location.hash = routes[0];
      go(7);
      window.scrollTo(0, 0);
      return;
    }
    if (
      n === 6 ||
      n === 5 ||
      n === 3 ||
      [...routes, "#goi-y", "#so", "#manga", "#plus", "#gift"].includes(location.hash)
    )
      history.replaceState(
        history.state,
        "",
        location.pathname +
          location.search +
          (n === 6 ? "#so" : n === 5 ? "#plus" : n === 3 ? "#manga" : ""),
      );
    go(n);
    window.scrollTo({ top: 0 });
    notify("");
  };
  const edit = () => show("goal");
  const close = () => show("");
  const hero = (
    <Hero
      q={quote}
      id={actual}
      now={now}
      ttl={ttl}
      select={(v) => {
        pick(v);
        go(0);
      }}
      problem={problem}
      busy={actual === "PQ" ? pending : loading}
      edit={() => show("manual")}
    />
  );
  const summary = (
    <PlanSummary
      q={manual.PQ ?? pq}
      goal={goal}
      now={now}
      ttl={ttl}
      failed={error || pending}
      edit={edit}
      open={page === 0 ? () => jump(1) : undefined}
    />
  );
  const calc = (
    <CalculatorPanel
      key={actual}
      q={quote}
      edit={() => show("manual")}
      now={now}
      ttl={ttl}
      failed={problem}
    />
  );
  return (
    <>
      <header>
        <div className="shell bar">
          <button className="brand" onClick={() => jump(4)}>
            <img src="/favicon.png" alt="" width="40" height="40" />
            Sổ Vàng
          </button>
          <nav>
            {(offline ? [4, 0, 1, 2, 3] : [7, 4, 0, 1, 2, 3]).map((i) => {
              const [title, art] = i === 7 ? (["Hôm nay", 8] as const) : nav[i];
              return (
                <button
                  key={i}
                  aria-current={i === (page === 6 ? 1 : page) ? "page" : undefined}
                  onClick={() => {
                    if (i === 2 && page !== 2) setStockCode("");
                    jump(i);
                  }}
                >
                  <Item id={art} />
                  {title}
                </button>
              );
            })}
          </nav>
          <div className="row plusActions">
            {!offline && (
              <button
                className="plusBtn"
                aria-current={page === 5 ? "page" : undefined}
                onClick={() => jump(5)}
              >
                <Crown /> Plus
              </button>
            )}
            <button className="iconBtn" aria-label="Cài đặt" onClick={() => show("config")}>
              <Settings2 />
            </button>
          </div>
        </div>
      </header>
      {!offline && (
        <Welcome
          active={(page === 4 || page === 7) && ["", "#hom-nay", "#goi-y"].includes(location.hash)}
          forced={tour}
          open={() => guide(true)}
          close={() => guide(false)}
        />
      )}
      {visit.version > 0 && (
        <Suspense fallback={page === 6 ? <main className="shell">Đang mở sổ…</main> : null}>
          <Ledger
            visit={visit.version}
            active={page === 6}
            today={dayVN(now)}
            back={() => jump(1)}
            seed={visit.seed}
          />
        </Suspense>
      )}
      {!offline && (
        <Today
          page={page}
          jump={(n) => {
            if (n === 0) pick("PQ");
            jump(n);
          }}
          now={now}
          q={pq}
          ttl={ttl}
          goal={goal}
          pending={pending}
          failed={error}
          reload={reload}
          watch={monitor}
          hasGoal={hasGoal}
          edit={edit}
        />
      )}
      {page === 6 || page === 7 ? null : page === 5 ? (
        <Suspense fallback={<main className="shell">Đang mở Plus…</main>}>
          <Plus />
        </Suspense>
      ) : page === 4 ? (
        <Quick
          log={(seed) => {
            enter((v) => ({ seed, version: v.version + 1 }));
            jump(6);
          }}
          goal={goal}
          ttl={ttl}
          now={now}
          edit={edit}
          view={(kind, code) => {
            if (kind === "gold") {
              pick(code);
              jump(0);
            } else {
              setStockCode(code);
              jump(2);
            }
          }}
        />
      ) : (
        <main
          className="shell stack realm"
          key={page}
          data-scene={["market", "vault", "tower", "library"][page]}
        >
          <div className="between title">
            <Portrait pose={(["market", "vault", "tower", "library"] as const)[page]} />
            <div>
              <h1>
                {
                  ["Thị trường vàng", "Kế hoạch tích lũy", "Thị trường cổ phiếu", "Góc kiến thức"][
                    page
                  ]
                }
              </h1>
              <div className="row caption">
                <Clock3 />{" "}
                {offline
                  ? "Bản lưu · " + today.split("-").reverse().join("/")
                  : new Intl.DateTimeFormat("vi-VN", {
                      dateStyle: "full",
                      timeZone: "Asia/Ho_Chi_Minh",
                    }).format(now)}{" "}
                · Giờ VN
              </div>
            </div>
            {page <= 1 && (
              <button
                className="borderBtn"
                disabled={pending || loading || offline}
                onClick={reload}
              >
                <RefreshCw className={pending || loading ? "spin" : ""} />
                {offline ? "Bản lưu" : pending || loading ? "Đang tải" : "Làm mới"}
              </button>
            )}
          </div>
          {page === 1 && (
            <a className="bkBanner" href="#so">
              <Item id={5} />
              <span>
                <strong>Sổ của tôi</strong>
                <small>Ghi từng món · Tính tiền cần bán · Xem báo cáo</small>
              </span>
              <b>Mở sổ →</b>
            </a>
          )}
          {offline && (
            <p className="alert">
              Bản xem thử với dữ liệu lưu ngày 26/12/2026. Không dùng để giao dịch.
            </p>
          )}
          {notice && (
            <p className="alert" role="status">
              {notice}
            </p>
          )}
          {page <= 1 && (
            <>
              {(error || boardError) && (
                <div className="alert" role="status">
                  Chưa tải được {error ? "Phú Quý" : ""}
                  {error && boardError ? " và " : ""}
                  {boardError ? "Vàng Today" : ""}. Giá cũ nếu có chỉ để tham khảo.{" "}
                  <button className="link" onClick={() => show("manual")}>
                    Nhập giá
                  </button>
                </div>
              )}
              <div className="dashboard top">
                {hero}
                {page === 0 ? (
                  summary
                ) : (
                  <Portfolio
                    q={manual.PQ ?? pq}
                    goal={goal}
                    edit={edit}
                    failed={error || pending}
                    ttl={ttl}
                    now={now}
                  />
                )}
              </div>
              {page === 1 && !offline && (
                <div className="svLinks">
                  <a href="#hana">Hana giải thích</a>
                  <a href="#gop-deu">Góp đều</a>
                  <a href="#lich-gop">Lịch tích lũy</a>
                  <a href="#so">Sổ tài sản</a>
                </div>
              )}
              {page === 0 ? (
                <>
                  <div className="dashboard">
                    <Chart
                      goal={actual === "PQ" ? goal : undefined}
                      quote={
                        problem || (pending && actual === "PQ") || (loading && actual !== "PQ")
                          ? undefined
                          : quote
                      }
                      now={now}
                      ttl={ttl}
                      key={actual + retry}
                      id={actual}
                      today={today}
                    />
                    {calc}
                  </div>
                  <Board
                    selected={actual}
                    rows={rows}
                    ttl={ttl}
                    now={now}
                    failed={boardError || loading}
                    pqFailed={error || pending}
                    choose={(v) => {
                      pick(v);
                      jump(0);
                    }}
                  />
                </>
              ) : (
                <div className="dashboard">
                  <div className="stack">
                    <section className="card stack">
                      <h2>
                        <Item id={9} /> Điều kiện cho {fmt(stepQty(goal))} chỉ
                      </h2>
                      {quote &&
                        !error &&
                        !pending &&
                        isRecent(quote, now, ttl) &&
                        quote.check === "match" && (
                          <p>
                            Giá bán{" "}
                            {quote.sell === goal.priority
                              ? "bằng"
                              : quote.sell < goal.priority
                                ? "thấp hơn"
                                : "cao hơn"}{" "}
                            mốc ưu tiên{" "}
                            {quote.sell === goal.priority
                              ? ""
                              : money(Math.abs(quote.sell - goal.priority))}
                            . Chênh lệch hiện tại {money(quote.sell - quote.buy)}/chỉ.
                          </p>
                        )}
                      {(
                        [
                          ["Giá bán dưới " + money(goal.limit), quote && quote.sell < goal.limit],
                          [
                            "Ưu tiên ≤ " + money(goal.priority),
                            quote && quote.sell <= goal.priority,
                          ],
                          [
                            "Chênh lệch ≤ " + money(goal.gap),
                            quote && quote.sell - quote.buy <= goal.gap,
                          ],
                          [
                            "Ngân sách đủ " + fmt(stepQty(goal)) + " chỉ trước phí",
                            quote && goal.budget !== null
                              ? goal.budget >= Math.round(quote.sell * stepQty(goal))
                              : undefined,
                          ],
                          [
                            "Chưa đủ " + fmt(goal.target) + " chỉ",
                            goal.held !== null ? goal.held < goal.target : undefined,
                          ],
                        ] as const
                      ).map(([name, ok], index) => (
                        <div key={name} className="between condition">
                          <span>
                            <Item id={[0, 3, 9, 4, 5][index]} />
                            {name}
                          </span>
                          <b>
                            {ok === undefined ||
                            !quote ||
                            error ||
                            pending ||
                            !isRecent(quote, now, ttl) ||
                            quote.check !== "match"
                              ? "Chưa xét"
                              : ok
                                ? "Đạt"
                                : "Chưa đạt"}
                          </b>
                        </div>
                      ))}
                      <small>
                        Mốc ưu tiên là tùy chọn. Chỉ đối chiếu giá nhẫn Phú Quý cùng ngày, trong{" "}
                        {ttl} phút và khớp hai bảng niêm yết của hãng. Đây là hai trang cùng nguồn.
                      </small>
                      <div className="row wrap">
                        <a href="https://phuquygroup.vn/" target="_blank" rel="noreferrer">
                          Bảng chính <ExternalLink />
                        </a>
                        <a href="https://banggia.phuquygroup.vn/" target="_blank" rel="noreferrer">
                          Bảng bán lẻ <ExternalLink />
                        </a>
                      </div>
                    </section>
                    {summary}
                  </div>
                  {calc}
                </div>
              )}
            </>
          )}
          {page === 2 && <Stocks now={now} ttl={ttl} today={today} initialCode={stockCode} />}
          {page === 3 && !offline && (
            <button className="plusTease" onClick={() => jump(5)}>
              <Crown /> Plus · 30 tập manga và 100 câu đố <span>→</span>
            </button>
          )}
          {page === 3 && <Learn />}
          <footer>
            <Info />{" "}
            <span>
              Dữ liệu chỉ để tham khảo. Hãy xác nhận giá, phí và điều kiện mua lại tại nơi giao
              dịch.
            </span>
          </footer>
          <div className="policyLinks">
            <a href="#bao-mat">Quyền riêng tư</a>
            <a href="#dieu-khoan">Điều khoản</a>
            <a href="#rui-ro">Rủi ro</a>
            <a href="#ho-tro">Hỗ trợ</a>
          </div>
        </main>
      )}
      {(page === 4 || page === 7) && notice && (
        <p role="status" className="alert">
          {notice}
        </p>
      )}
      {modal && (
        <Modal
          title={{ goal: "Chỉnh kế hoạch", manual: "Nhập giá thủ công", config: "Cài đặt" }[modal]}
          close={close}
        >
          {modal === "config" && !offline && (
            <Appearance
              theme={theme}
              open={() => {
                close();
                guide(true);
              }}
            />
          )}
          {modal === "goal" ? (
            <GoalEditor
              goal={goal}
              remember={remember}
              save={(g, r) => {
                update(g);
                setHasGoal(true);
                keep(r);
                notify("");
                try {
                  if (r) localStorage.setItem(goalKey, JSON.stringify(g));
                  else localStorage.removeItem(goalKey);
                } catch {
                  keep(false);
                  notify(
                    "Không thể cập nhật bộ nhớ trình duyệt. Kiểm tra lại dữ liệu trên thiết bị.",
                  );
                }
                close();
              }}
            />
          ) : modal === "config" ? (
            <Config
              ttl={ttl}
              keepTTL={keepTTL}
              apply={(t, persist) => {
                limit(t);
                setKeepTTL(persist);
                notify("");
                try {
                  if (persist) localStorage.setItem(ttlKey, String(t));
                  else localStorage.removeItem(ttlKey);
                } catch {
                  setKeepTTL(false);
                  notify("Không thể cập nhật hạn giá đã lưu trên thiết bị.");
                }
                close();
              }}
            />
          ) : (
            <Manual
              id={actual}
              current={manual[actual]}
              apply={(v) => {
                setManual({ ...manual, [actual]: v });
                close();
              }}
            />
          )}
        </Modal>
      )}
      <Policy
        returnHash={
          page === 7
            ? "#hom-nay"
            : page === 6
              ? "#so"
              : page === 5
                ? "#plus"
                : page === 3
                  ? "#manga"
                  : ""
        }
      />
    </>
  );
}
