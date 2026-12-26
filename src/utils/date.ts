export function getTodayIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getLocalDayUtcRange(date: Date = new Date()): {
  startIso: string;
  endIso: string;
} {
  const start = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    0,
    0,
    0,
    0
  );
  const end = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + 1,
    0,
    0,
    0,
    0
  );
  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
  };
}

export function formatDurationMinutes(totalSeconds: number): string {
  if (totalSeconds <= 0) {
    return "0m";
  }

  const wholeSeconds = Math.floor(totalSeconds);
  if (wholeSeconds < 60) {
    return `${wholeSeconds}s`;
  }

  const totalMinutes = Math.floor(wholeSeconds / 60);
  if (totalMinutes < 60) {
    return `${totalMinutes}m`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;
  return `${hours}h ${String(remainingMinutes).padStart(2, "0")}m`;
}
