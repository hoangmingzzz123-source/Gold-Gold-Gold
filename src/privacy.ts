import { validGoal, type Goal } from "./finance.ts";

export const goalKey = "landosol-goal-v2";
export const ttlKey = "gold-ttl";
export const legacyKey = "landosol-settings";
export const catKey = "sv-cat-v1";
export const localKeys = [
  catKey,
  goalKey,
  ttlKey,
  legacyKey,
  "sv-vault-v1",
  "sv-study-v1",
  "sv-pocket-v1",
  "sv-theme",
  "sv-intro",
];
type Local = Pick<Storage, "getItem" | "removeItem">;
export function readLocal(storage: Local) {
  let goal: Goal | null = null;
  let damaged = false;
  const raw = storage.getItem(goalKey);
  if (raw !== null) {
    try {
      const parsed = JSON.parse(raw);
      if (validGoal(parsed)) {
        const { target, held, budget, cost, limit, priority, gap } = parsed;
        goal = { target, held, budget, cost, limit, priority, gap };
      } else damaged = true;
    } catch {
      damaged = true;
    }
  }
  const t = storage.getItem(ttlKey);
  const ttl = t !== null && Number.isInteger(+t) && +t >= 1 && +t <= 1440 ? +t : null;
  return { goal, ttl, damaged: damaged || (t !== null && ttl === null) };
}

export function currentLocal() {
  try {
    return readLocal(window.localStorage);
  } catch {
    return null;
  }
}
export function clearLocal(storage: Local) {
  let success = true;
  for (const key of localKeys) {
    try {
      storage.removeItem(key);
      if (storage.getItem(key) !== null) success = false;
    } catch {
      success = false;
    }
  }
  return success;
}
