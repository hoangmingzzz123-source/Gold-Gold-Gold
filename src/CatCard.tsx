import { ChevronRight, Download } from "lucide-react";
import { useEffect, useState } from "react";
import { catGame } from "./cat/model.js";
import { catKey } from "./privacy";

const g = /* @__PURE__ */ catGame();
function currentCat() {
  try {
    const saved = JSON.parse(localStorage.getItem(catKey) ?? "null");
    if (g.valid(saved)) return g.roll(saved);
  } catch {}
  return g.fresh();
}
export default function CatCard({ today }: { today: string }) {
  const [cat, setCat] = useState(currentCat);
  useEffect(() => {
    const sync = () => setCat(currentCat());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("storage", sync);
    };
  }, [today]);
  const m = g.info(cat);
  const [x, y, w, h] = g.bounds[cat.skin],
    side = Math.max(w, h);
  const pos = [y, 1254 - x - w, 1254 - y - h, x].map((n) => (n * 100) / 1254 + "%").join(" ");
  return (
    <a href="#meo-than-tai" className="pRow catCard">
      <span className="catHead" aria-hidden="true">
        <img
          src="/bong.webp"
          alt=""
          style={{
            width: 125400 / side + "%",
            left: (((side - w) / 2 - x) * 100) / side + "%",
            top: (((side - h) / 2 - y) * 100) / side + "%",
            clipPath: "inset(" + pos + ")",
          }}
        />
      </span>
      <span>
        <b>Mèo Thần Tài · {cat.name}</b>
        <small>
          {m.used === 6 ? "Đã chăm đủ hôm nay" : "Hôm nay " + m.used + "/6 lượt"} · {cat.score} ♥
        </small>
        <small>{m.next}</small>
      </span>
      <ChevronRight aria-hidden="true" />
    </a>
  );
}

export function CatInstaller() {
  const [code, setCode] = useState("");
  const [msg, say] = useState("");
  const [open, expand] = useState(false);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    fetch("/MeoThanTai.js", { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok || !res.headers.get("Content-Type")?.includes("javascript")) throw Error();
        const data = await res.text();
        if (!data.startsWith("// Variables used by Scriptable.")) throw Error();
        if (!controller.signal.aborted) setCode(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) say("Chưa tải được mã. Kết nối mạng và mở lại mục này.");
      });
    return () => controller.abort();
  }, [open]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      say("Đã sao chép. Hãy dán vào một script mới trong Scriptable.");
    } catch {
      say("Không sao chép được. Hãy tải tệp .js hoặc chọn mã bên dưới.");
    }
  }
  return (
    <details
      className="svPanel catInstall"
      onToggle={(e) => {
        expand(e.currentTarget.open);
        say("");
      }}
    >
      <summary>Widget Mèo Thần Tài cho iPhone</summary>
      <div className="stack">
        <p>Widget riêng cho Bông. Bạn có thể giữ widget giá vàng và thêm mèo bên cạnh.</p>
        <ol className="pSteps">
          <li>
            Cài{" "}
            <a
              target="_blank"
              rel="noreferrer"
              href="https://apps.apple.com/vn/app/scriptable/id1405459188"
            >
              Scriptable ↗
            </a>
            . Sao chép mã và tạo script mới tên “Mèo Thần Tài”.
          </li>
          <li>
            Dán mã, lưu và chạy thử. Thêm widget Scriptable cỡ vừa, chọn script vừa tạo và chọn Run
            Script khi chạm. Để trống Parameter.
          </li>
          <li>
            Chạm nền để mở tủ đồ và Nhớ nhịp. Các nút chăm trực tiếp cần iOS 17 trở lên và bản
            Scriptable hỗ trợ.
          </li>
        </ol>
        <div className="row wrap">
          <button className="solid" disabled={!code} onClick={copy}>
            Sao chép mã mèo
          </button>
          <a href="/MeoThanTai.js" download="MeoThanTai.js">
            <Download size={16} /> Tải tệp .js
          </a>
        </div>
        {msg && <p role="status">{msg}</p>}
        {code && (
          <details>
            <summary>Xem mã để sao chép thủ công</summary>
            <textarea
              readOnly
              rows={5}
              aria-label="Mã widget mèo"
              value={code}
              onFocus={(e) => e.target.select()}
            />
          </details>
        )}
        <small>
          Web và Scriptable lưu tiến độ riêng trên máy. Trò chơi không cần thông tin tài sản hay tài
          khoản.
        </small>
        <a href="#meo-than-tai">Chơi trên web →</a>
      </div>
    </details>
  );
}
