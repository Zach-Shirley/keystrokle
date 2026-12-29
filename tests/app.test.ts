import { describe, expect, it } from "vitest";
import { emptyStats, liveStreak, recordResult } from "../src/storage";
import { shareText } from "../src/share";
import { score } from "../src/feedback";

describe("stats", () => {
  it("builds and breaks streaks", () => {
    let s = emptyStats();
    s = recordResult(s, "2026-11-21", "2026-11-20", true, 4);
    s = recordResult(s, "2026-11-22", "2026-11-21", true, 5);
    expect(s.streak).toBe(2);
    expect(s.maxStreak).toBe(2);
    expect(s.dist).toEqual({ 4: 1, 5: 1 });
    s = recordResult(s, "2026-11-24", "2026-11-23", true, 3); // skipped a day
    expect(s.streak).toBe(1);
    s = recordResult(s, "2026-11-25", "2026-11-24", false, 6);
    expect(s).toMatchObject({ played: 4, wins: 3, streak: 0, maxStreak: 2 });
  });

  it("counts a day only once", () => {
    const s = recordResult(emptyStats(), "2026-11-21", "2026-11-20", true, 4);
    expect(recordResult(s, "2026-11-21", "2026-11-20", true, 2)).toBe(s);
  });

  it("shows a lapsed streak as zero", () => {
    const s = recordResult(emptyStats(), "2026-11-21", "2026-11-20", true, 4);
    expect(liveStreak(s, "2026-11-22", "2026-11-21")).toBe(1);
    expect(liveStreak(s, "2026-11-23", "2026-11-22")).toBe(0);
  });
});

describe("share", () => {
  it("prints an emoji grid without the answer", () => {
    const rows = ["ggggg", "Paris"].map((g) => ({ guess: g, marks: score(g, "Paris") }));
    const text = shareText({ label: "#1", rows, won: true, maxGuesses: 6, url: "https://example.test" });
    expect(text).toBe("Keystrokle #1 2/6\n🟥🟥🟧🟥🟥\n🟩🟩🟩🟩🟩\nhttps://example.test");
    expect(text).not.toMatch(/Paris|g/);
  });

  it("marks a loss with X", () => {
    const rows = [{ guess: "aaaaa", marks: score("aaaaa", "Paris") }];
    expect(shareText({ label: "practice", rows, won: false, maxGuesses: 6, url: "u" })).toMatch(/^Keystrokle practice X\/6/);
  });
});

import { validRow } from "../src/storage";
describe("save validation", () => {
  it("rejects malformed rows", () => {
    expect(validRow({ guess: "Paris", marks: ["exact", "exact", "exact", "exact", "exact"] })).toBe(true);
    expect(validRow(null)).toBe(false);
    expect(validRow({ guess: "ABCDE" })).toBe(false);
    expect(validRow({ guess: "abc", marks: ["far", "far", "far"] })).toBe(false);
    expect(validRow({ guess: "abcde", marks: ["far", "far", "far", "far", "nope"] })).toBe(false);
  });
});

import { coachLine, type CoachView } from "../src/coach";
describe("the line above the keyboard", () => {
  const view = (over: Partial<CoachView> = {}): CoachView => ({
    rows: [], current: ["", "", "", "", ""], slot: 0, left: 90, flipShift: false, shifted: false, touch: false, fresh: true, ...over,
  });
  const rows = [{ guess: "iArug", marks: score("iArug", "Paris") }];

  it("starts a newcomer off with what to do, then says to check", () => {
    expect(coachLine(view())).toBe("Type any 5 keys. The colours show how close each one is.");
    expect(coachLine(view({ current: [..."hello"] }))).toBe("Press Enter to check.");
    expect(coachLine(view({ current: [..."hello"], touch: true }))).toBe("Tap Enter to check.");
  });

  it("explains each colour in words when its box is chosen", () => {
    const at = (slot: number, over = {}) => coachLine(view({ rows, slot, fresh: false, left: 9, ...over }));
    expect(at(0)).toBe("Box 1: The answer is 2 keys from i. 9 possible.");
    expect(at(1, { flipShift: true, shifted: true })).toBe("Box 2: A is the right key. Turn ⇧ Shift off.");
    expect(at(2)).toBe("Box 3: r is right.");
    expect(at(3)).toBe("Box 4: The answer is right next to u. 9 possible.");
    expect(at(4)).toBe("Box 5: g is 3 or more keys away. 9 possible.");
  });

  it("tells a newcomer about the lit keys and the other boxes", () => {
    expect(coachLine(view({ rows, left: 20 }))).toMatch(/Try a lit key, or click another box\.$/);
  });
});
