import { formatShortDate, localDate, localDateDaysAgo } from "@/shared/lib/dates";
import type { AgendaDay, AgendaSession } from "./types";

/** "Hoy", "Ayer", "3 de diciembre" or, from another year, "3 de diciembre de 2025". */
export function dayLabel(date: string, now = new Date()) {
  const today = localDate(now);
  if (date === today) return "Hoy";
  if (date === localDateDaysAgo(1, now)) return "Ayer";
  const short = formatShortDate(date);
  return date.slice(0, 4) === today.slice(0, 4) ? short : `${short} de ${date.slice(0, 4)}`;
}

/** Sessions (already sorted, newest first) grouped by day, keeping the order. */
export function groupByDay(sessions: AgendaSession[], now = new Date()): AgendaDay[] {
  const days: AgendaDay[] = [];
  for (const session of sessions) {
    const last = days.at(-1);
    if (last?.date === session.session_date) {
      last.sessions.push(session);
    } else {
      days.push({
        date: session.session_date,
        label: dayLabel(session.session_date, now),
        sessions: [session],
      });
    }
  }
  return days;
}
