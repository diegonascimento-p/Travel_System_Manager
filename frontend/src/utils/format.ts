const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Formats a YYYY-MM-DD date as "15 March 2024" without shifting it across time zones. */
export function formatEventDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}


const startFormatters = new Map<string | undefined, Intl.DateTimeFormat>();

/** A 24-hour day/month/year hour:minute formatter for a time zone (the browser's when undefined), created once. */
function startFormatter(timeZone: string | undefined): Intl.DateTimeFormat {
  let formatter = startFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    startFormatters.set(timeZone, formatter);
  }
  return formatter;
}

/** Formats a YYYY-MM-DD date as "15/03/2024" without shifting it across time zones. */
export function formatNumericDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

/**
 * Formats an ISO 8601 timestamp as "DD/MM/YYYY HH:mm" (24-hour) in the given time zone, by default the
 * user's local (browser) time zone.
 */
export function formatStartTime(timestamp: string, timeZone?: string): string {
  const parts = startFormatter(timeZone).formatToParts(new Date(timestamp));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("day")}/${part("month")}/${part("year")} ${part("hour")}:${part("minute")}`;
}

/**
 * The start of a calendar event: its date and time in the user's local time zone, or only its date
 * for all-day events, which have no start time.
 */
export function formatEventStart(event: { date: string; start: string | null }, timeZone?: string): string {
  return !event.start ? formatNumericDate(event.date) : formatStartTime(event.start, timeZone);
}
