import {
  formatDurationMinutes,
  getLocalDayUtcRange,
  getTodayIsoDate,
} from "../src/utils/date";

describe("getTodayIsoDate", () => {
  test("formats local date as YYYY-MM-DD with leading zeros", () => {
    const date = new Date(2026, 0, 5); // 5 de janeiro de 2026
    expect(getTodayIsoDate(date)).toBe("2026-01-05");
  });

  test("formats double-digit month and day correctly", () => {
    const date = new Date(2026, 11, 25); // 25 de dezembro de 2026
    expect(getTodayIsoDate(date)).toBe("2026-12-25");
  });

  test("defaults to current local date when no argument is provided", () => {
    expect(getTodayIsoDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("getLocalDayUtcRange", () => {
  test("returns UTC ISO boundaries spanning the full local calendar day", () => {
    const date = new Date(2026, 11, 25, 22, 30, 0);
    const { startIso, endIso } = getLocalDayUtcRange(date);

    const expectedStart = new Date(2026, 11, 25, 0, 0, 0, 0);
    const expectedEnd = new Date(2026, 11, 26, 0, 0, 0, 0);

    expect(startIso).toBe(expectedStart.toISOString());
    expect(endIso).toBe(expectedEnd.toISOString());
    expect(new Date(endIso).getTime() - new Date(startIso).getTime()).toBe(
      24 * 60 * 60 * 1000
    );
  });

  test("defaults to today when called without arguments", () => {
    const { startIso, endIso } = getLocalDayUtcRange();
    expect(new Date(startIso).getTime()).toBeLessThan(
      new Date(endIso).getTime()
    );
  });
});

describe("formatDurationMinutes", () => {
  test("returns 0m for zero or negative seconds", () => {
    expect(formatDurationMinutes(0)).toBe("0m");
    expect(formatDurationMinutes(-120)).toBe("0m");
  });

  test("formats sub-minute durations in seconds", () => {
    expect(formatDurationMinutes(5)).toBe("5s");
    expect(formatDurationMinutes(45.9)).toBe("45s");
    expect(formatDurationMinutes(59)).toBe("59s");
  });

  test("formats durations under one hour in minutes", () => {
    expect(formatDurationMinutes(60)).toBe("1m");
    expect(formatDurationMinutes(1500)).toBe("25m");
    expect(formatDurationMinutes(59 * 60)).toBe("59m");
  });

  test("formats durations of one hour or more as Xh YYm", () => {
    expect(formatDurationMinutes(3600)).toBe("1h 00m");
    expect(formatDurationMinutes(3900)).toBe("1h 05m");
    expect(formatDurationMinutes(7500)).toBe("2h 05m");
  });
});
