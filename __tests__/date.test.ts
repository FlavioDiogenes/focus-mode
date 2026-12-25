import { formatDurationMinutes, getTodayIsoDate } from "../src/utils/date";

describe("getTodayIsoDate", () => {
  test("formats local date as YYYY-MM-DD with leading zeros", () => {
    const date = new Date(2026, 0, 5); // 5 de janeiro de 2026
    expect(getTodayIsoDate(date)).toBe("2026-01-05");
  });

  test("formats double-digit month and day correctly", () => {
    const date = new Date(2026, 11, 25); // 25 de dezembro de 2026
    expect(getTodayIsoDate(date)).toBe("2026-12-25");
  });
});

describe("formatDurationMinutes", () => {
  test("returns 0m for zero or negative seconds", () => {
    expect(formatDurationMinutes(0)).toBe("0m");
    expect(formatDurationMinutes(-120)).toBe("0m");
  });

  test("formats durations under one hour in minutes", () => {
    expect(formatDurationMinutes(1500)).toBe("25m");
    expect(formatDurationMinutes(59 * 60)).toBe("59m");
  });

  test("formats durations of one hour or more as Xh YYm", () => {
    expect(formatDurationMinutes(3600)).toBe("1h 00m");
    expect(formatDurationMinutes(3900)).toBe("1h 05m");
    expect(formatDurationMinutes(7500)).toBe("2h 05m");
  });
});
