import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import Learn from "./Learn";
import { Portrait } from "./Guide";
import Policy from "./Policy";
import "./index.css";
function Academy() {
  return (
    <main className="shell stack realm academy" data-scene="library">
      <div className="between title">
        <Portrait pose="library" />
        <div>
          <h1>Sổ Vàng · Học đầu tư</h1>
          <small>Truyện tranh và bài tập miễn phí</small>
        </div>
      </div>
      <div className="policyLinks">
        <a href="#bao-mat">Quyền riêng tư</a>
        <a href="#dieu-khoan">Điều khoản</a>
        <a href="#rui-ro">Rủi ro</a>
        <a href="#ho-tro">Hỗ trợ</a>
      </div>
      <Learn />
      <Policy />
    </main>
  );
}
if (
  import.meta.env.PROD &&
  import.meta.env.MODE !== "academy" &&
  window.isSecureContext &&
  "serviceWorker" in navigator
) {
  window.addEventListener(
    "load",
    () => {
      void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
    },
    { once: true },
  );
}
const Root = import.meta.env.MODE === "academy" ? Academy : App;

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
);
