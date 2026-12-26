import type { ReactNode } from "react";
const poses = {
  market: 0,
  vault: 1,
  tower: 2,
  library: 3,
  explain: 4,
  wait: 5,
  buy: 6,
  sell: 7,
  stop: 8,
};
export type Pose = keyof typeof poses;
const position = (i: number, n: number) =>
  ((i % n) * 100) / (n - 1) + "% " + (Math.floor(i / n) * 100) / (n - 1) + "%";
export function Item({ id }: { id: number }) {
  return (
    <i className="itemArt" aria-hidden="true" style={{ backgroundPosition: position(id, 4) }} />
  );
}
export function Portrait({ pose }: { pose: Pose }) {
  return (
    <span
      key={pose}
      className="portrait"
      aria-hidden="true"
      data-pose={pose}
      style={{ backgroundPosition: position(poses[pose], 3) }}
    />
  );
}
export default function Guide({
  pose = "explain",
  children,
}: {
  pose?: Pose;
  children: ReactNode;
}) {
  return (
    <div className="guideChat">
      <Portrait pose={pose} />
      <div className="bubble">{children}</div>
    </div>
  );
}
