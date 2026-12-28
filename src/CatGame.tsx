import { useLayoutEffect, useRef } from "react";
import { catKey } from "./privacy";
import { catGame } from "./cat/model.js";
import { mountCat } from "./cat/mount.js";
import theme from "./cat/theme.css?raw";
import view from "./cat/view.html?raw";

// Scope the self-contained game's styles and IDs to this screen.
export default function CatGame() {
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = host.current!;
    const root = el.shadowRoot ?? el.attachShadow({ mode: "open" });
    const sync = () => {
      el.dataset.theme = document.documentElement.dataset.theme;
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    root.innerHTML = "<style>" + theme + "</style>" + view;
    const dispose = mountCat(root, catGame(), "/bong.webp", false, catKey);
    return () => {
      observer.disconnect();
      dispose();
      root.replaceChildren();
    };
  }, []);
  return <div className="svCatGame" ref={host} />;
}
