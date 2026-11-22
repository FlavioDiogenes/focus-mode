import { formatTime, getRemainingSeconds } from "../src/utils/timer";

describe("formatTime", () => {
  test("should format time correctly for positive seconds", () => {
    expect(formatTime(0)).toBe("00:00");
    expect(formatTime(5)).toBe("00:05");
    expect(formatTime(5.9)).toBe("00:05");
    expect(formatTime(65)).toBe("01:05");
    expect(formatTime(3600)).toBe("60:00");
  });

  test("should return '00:00' for negative seconds", () => {
    expect(formatTime(-1)).toBe("00:00");
    expect(formatTime(-100)).toBe("00:00");
  });
});

describe("getRemainingSeconds", () => {
  test("should return 0 if endTime is less than or equal to startTime", () => {
    const startTime = 10000;
    const endTime = startTime - 1000;
    expect(getRemainingSeconds(startTime, endTime)).toBe(0);

    const endTime2 = startTime;
    expect(getRemainingSeconds(startTime, endTime2)).toBe(0);
  });
  test("should return the correct remaining seconds if endTime is greater than startTime", () => {
    const startTime = 10000;
    const endTime = startTime + 20000; // 20 seconds later
    expect(getRemainingSeconds(startTime, endTime)).toBe(20);

    const endTime2 = startTime + 100; //  1 seconds later
    expect(getRemainingSeconds(startTime, endTime2)).toBe(1);

    const endTime3 = startTime + 1001; //  2 seconds later
    expect(getRemainingSeconds(startTime, endTime3)).toBe(2);
  });
});
