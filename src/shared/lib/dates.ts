// Dates as Serenella sees them: always in Uruguay's time zone, whatever the server's is
// (the hosting runs in UTC, where after 21:00 it's already "tomorrow").

export const TIME_ZONE = "America/Montevideo";

function parts(date: Date) {
  const values = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return { date: `${values.year}-${values.month}-${values.day}`, hour: Number(values.hour) };
}

/** YYYY-MM-DD of `date` in Uruguay (the format of `session_date`). */
export function localDate(date = new Date()) {
  return parts(date).date;
}

/** YYYY-MM-DD `days` before `date`, in Uruguay. */
export function localDateDaysAgo(days: number, date = new Date()) {
  const [year, month, day] = localDate(date).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day - days)).toISOString().slice(0, 10);
}

/** "Buen día" until 12, "Buenas tardes" until 20, then "Buenas noches". */
export function greeting(date = new Date()) {
  const { hour } = parts(date);
  if (hour >= 5 && hour < 12) return "Buen día";
  if (hour >= 12 && hour < 20) return "Buenas tardes";
  return "Buenas noches";
}

/** "Jueves 3 de diciembre". */
export function formatLongDate(date = new Date()) {
  const text = new Intl.DateTimeFormat("es-UY", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
  return text.charAt(0).toUpperCase() + text.slice(1).replace(",", "");
}

/** "3 de diciembre" for a YYYY-MM-DD date. */
export function formatShortDate(isoDate: string) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat("es-UY", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}
