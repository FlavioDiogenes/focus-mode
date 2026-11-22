export function formatTime(totalSeconds: number): string {
  if (totalSeconds < 0) {
    return "00:00";
  }
  const wholeSeconds = Math.floor(totalSeconds);

  const minutes = Math.floor(wholeSeconds / 60);
  const seconds = wholeSeconds % 60;
  const formattedMinutes = minutes.toString().padStart(2, "0");
  const formattedSeconds = seconds.toString().padStart(2, "0");
  return `${formattedMinutes}:${formattedSeconds}`;
}

export function getRemainingSeconds(
  startTime: number,
  endTime: number,
): number {
  const difference = endTime - startTime;
  if (difference <= 0) {
    return 0;
  }
  return Math.ceil(difference / 1000);
}
