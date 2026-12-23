/** "2026-12-23" as "23 Dec", India time. */
export const shortDate = (d: string) =>
  new Date(`${d}T00:00:00+05:30`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });
