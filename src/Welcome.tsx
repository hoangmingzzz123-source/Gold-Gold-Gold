import { useLayoutEffect, useState } from "react";
import { Moon, Sun, Monitor, X } from "lucide-react";
import { Modal } from "./Dialogs";
import { Portrait, type Pose } from "./Guide";
const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const save = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};
const themes = ["auto", "light", "dark"];
export function useTheme() {
  const [value, choose] = useState(() => {
    const v = read("sv-theme");
    return v && themes.includes(v) ? v : "auto";
  });
  useLayoutEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    function sync() {
      const dark = value === "dark" || (value === "auto" && media.matches);
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", dark ? "#171529" : "#f6f3ff");
    }
    sync();
    const update = (e: StorageEvent) => {
      if (e.key === null || e.key === "sv-theme")
        choose(e.newValue && themes.includes(e.newValue) ? e.newValue : "auto");
    };
    window.addEventListener("storage", update);
    media.addEventListener("change", sync);
    return () => {
      window.removeEventListener("storage", update);
      media.removeEventListener("change", sync);
    };
  }, [value]);
  return {
    value,
    set: (v: string) => {
      choose(v);
      return save("sv-theme", v);
    },
  };
}
export function Appearance({
  theme,
  open,
}: {
  theme: ReturnType<typeof useTheme>;
  open: () => void;
}) {
  const [failed, warn] = useState(false);
  return (
    <div className="stack">
      <h3>Giao diện</h3>
      <div className="svThemes">
        {[Monitor, Sun, Moon].map((Icon, i) => (
          <button
            type="button"
            key={i}
            aria-pressed={theme.value === themes[i]}
            onClick={() => warn(!theme.set(themes[i]))}
          >
            <Icon size={17} />
            {["Tự động", "Sáng", "Tối"][i]}
          </button>
        ))}
      </div>
      {failed && <small>Chỉ áp dụng được trong thẻ này.</small>}
      <button type="button" className="link" onClick={open}>
        Hướng dẫn sử dụng · Sổ Vàng 1.6
      </button>
    </div>
  );
}
const tour: [Pose, string, string, string, string][] = [
  [
    "market",
    "Hiểu giá mua và bán",
    "Bạn muốn mua vàng? Hãy xem giá tiệm bán ra. Khi bán lại, bạn nhận giá tiệm mua vào. Chạm thẻ giá để xem chi tiết.",
    "Xem giá",
    "#hom-nay",
  ],
  [
    "explain",
    "Lập kế hoạch vừa sức",
    "Nhập lượng muốn tích lũy và ngân sách còn lại. Hana chỉ so điều kiện bạn đặt. Bạn cũng có thể thử góp đều bằng số liệu giả định.",
    "Thử góp đều",
    "#gop-deu",
  ],
  [
    "vault",
    "Giữ sổ trên thiết bị",
    "Mở Sổ của tôi → Bảo mật để bật lưu mã hóa. Nếu chưa bật, dữ liệu tạm mất khi tải lại. Tải bản sao trước khi đổi máy.",
    "Mở sổ",
    "#so",
  ],
];
export default function Welcome({
  active,
  forced,
  open,
  close,
}: {
  active: boolean;
  forced: boolean;
  open: () => void;
  close: () => void;
}) {
  const [done, finish] = useState(() => read("sv-intro") === "1");
  const [index, jump] = useState(0);
  function skip() {
    finish(true);
    save("sv-intro", "1");
    jump(0);
    close();
  }
  const [pose, title, detail, action, url] = tour[index];
  if (forced)
    return (
      <Modal title="Làm quen với Sổ Vàng" close={skip}>
        <div key={index} className="svTour stack">
          <Portrait pose={pose} />
          <small>Bước {index + 1} / 3</small>
          <h3>{title}</h3>
          <p>{detail}</p>
          <div className="row wrap">
            <a className="borderBtn" href={url} onClick={skip}>
              {action}
            </a>
            <button className="solid" onClick={() => (index === 2 ? skip() : jump(index + 1))}>
              {index === 2 ? "Hoàn tất" : "Tiếp tục"}
            </button>
          </div>
          {index > 0 && (
            <button className="link" onClick={() => jump(index - 1)}>
              Quay lại
            </button>
          )}
        </div>
      </Modal>
    );
  return !done && active ? (
    <div className="svIntro">
      <button onClick={open}>
        Mới dùng Sổ Vàng? <b>Khám phá 3 bước →</b>
      </button>
      <button aria-label="Ẩn hướng dẫn" onClick={skip}>
        <X size={16} />
      </button>
    </div>
  ) : null;
}
