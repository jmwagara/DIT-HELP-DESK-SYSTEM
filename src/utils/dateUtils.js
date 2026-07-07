/**
 * Light utility helpers for calendars & time‑zones.
 * Uses the browser’s Intl API only (no heavy deps).
 */

export const toISODate = (d) => new Date(d).toISOString().split("T")[0];
export const toISODateTime = (d) => new Date(d).toISOString();

/* month helpers */
export const startOfMonthISO = (d) => {
  const date = new Date(d); date.setDate(1);  date.setHours(0,0,0,0);
  return date.toISOString();
};
export const endOfMonthISO = (d) => {
  const date = new Date(d);
  date.setMonth(date.getMonth() + 1, 0);      // last day
  date.setHours(23,59,59,999);
  return date.toISOString();
};

/* same‑day check */
export const isSameDay = (a, b) =>
  new Date(a).toDateString() === new Date(b).toDateString();

/* simple local formatting */
export const fmtDate = (iso) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(iso));
export const fmtTime = (iso) =>
  new Intl.DateTimeFormat(undefined, { timeStyle: "short" }).format(new Date(iso));

/* filter events in [start, end] (ISO) */
export const filterEvents = (events, startISO, endISO) => {
  const start = new Date(startISO).getTime();
  const end   = new Date(endISO).getTime();
  return events.filter(({ start_datetime }) => {
    const t = new Date(start_datetime).getTime();
    return t >= start && t <= end;
  });
};
