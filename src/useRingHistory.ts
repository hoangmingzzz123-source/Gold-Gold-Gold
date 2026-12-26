import { useEffect, useState } from "react";
import { historyPQ, offline } from "./data";
import type { Point } from "./finance";

// Fetch independently of the current quote. The board and chart share the
// per-day promise cache, so opening the details never duplicates the batch.
export function useRingHistory(active: boolean, today: string, revision = 0) {
  const key = active && !offline ? today + "/" + revision : "";
  const [batch, set] = useState({ key: "", rows: [] as Point[], loading: false });
  useEffect(() => {
    if (!key) return;
    let stopped = false;
    const timer = setTimeout(() => {
      let rows: Point[] = [];
      const update = (loading: boolean) => {
        if (!stopped) set({ key, rows, loading });
      };
      update(true);
      historyPQ(
        today,
        21,
        () => stopped,
        (data) => {
          rows = data;
          if (rows.length === 7 || rows.length === 14) update(true);
        },
      )
        .catch(() => {})
        .finally(() => update(false));
    }, 0);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [key, today]);
  return batch.key === key ? batch : { rows: [] as Point[], loading: !!key };
}
