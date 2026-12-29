import type { Mark } from "./feedback";
import type { Row } from "./storage";

export interface CoachView {
  rows: Row[];
  current: string[];
  slot: number;
  /** Characters this slot could still be. */
  left: number;
  /** The slot's answer can only be on the other Shift layer. */
  flipShift: boolean;
  shifted: boolean;
  touch: boolean;
  /** Still learning: has not yet picked a box or finished a second guess. */
  fresh: boolean;
}

const STEP: Record<Mark, (ch: string) => string> = {
  exact: (ch) => `${ch} is right.`,
  case: (ch) => `${ch} is the right key.`,
  near1: (ch) => `The answer is right next to ${ch}.`,
  near2: (ch) => `The answer is 2 keys from ${ch}.`,
  far: (ch) => `${ch} is 3 or more keys away.`,
};

/** The line above the keyboard: what the last guess says about the chosen box, and what to do next. */
export function coachLine(v: CoachView): string {
  const press = v.touch ? "Tap" : "Press";
  const last = v.rows[v.rows.length - 1];
  const full = v.current.every((c) => c !== "");
  if (full && !(last && last.guess === v.current.join(""))) return `${press} Enter to check.`;
  if (!last) return "Type any 5 keys. The colours show how close each one is.";
  const mark = last.marks[v.slot];
  const ch = [...last.guess][v.slot];
  const say = `Box ${v.slot + 1}: ${STEP[mark](ch)}`;
  if (mark === "exact") return say;
  if (v.flipShift) return `${say} ${v.shifted ? "Turn ⇧ Shift off." : "It needs ⇧ Shift."}`;
  if (v.fresh) return `${say} Try a lit key, or ${v.touch ? "tap" : "click"} another box.`;
  return `${say} ${v.left} possible.`;
}
