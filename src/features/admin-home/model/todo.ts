import type { ClientLink, TodoItem } from "./types";

/** Spec 009: a client with no session for 3 weeks shows up in "Para hacer". */
export const NO_VISIT_DAYS = 21;
const MAX_PER_KIND = 5;

type TodoInput = {
  pendingInquiries: number;
  sessionsWithoutNotes: { id: string; client: ClientLink; date: string; therapy: string | null }[];
  /** Days since the last session, per client (null: never came). */
  lastVisits: { client: ClientLink; days: number | null; whatsapp: string | null }[];
  /** Beyond this many days they go to "Hace tiempo que no vienen" instead. */
  recontactDays: number;
};

/**
 * What Serenella should do next, most urgent first: unanswered inquiries, sessions
 * without notes (newest first) and clients who stopped coming recently (closest to
 * three weeks first, while it's still natural to write).
 */
export function buildTodo({
  pendingInquiries,
  sessionsWithoutNotes,
  lastVisits,
  recontactDays,
}: TodoInput): TodoItem[] {
  const inquiries: TodoItem[] =
    pendingInquiries > 0 ? [{ kind: "inquiries", count: pendingInquiries }] : [];

  const notes: TodoItem[] = [...sessionsWithoutNotes]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, MAX_PER_KIND)
    .map((session) => ({
      kind: "notes",
      sessionId: session.id,
      client: session.client,
      date: session.date,
      therapy: session.therapy,
    }));

  const noVisit: TodoItem[] = lastVisits
    .filter(
      (row): row is typeof row & { days: number } =>
        row.days !== null && row.days >= NO_VISIT_DAYS && row.days <= recontactDays,
    )
    .sort((a, b) => a.days - b.days)
    .slice(0, MAX_PER_KIND)
    .map((row) => ({
      kind: "no-visit",
      client: row.client,
      days: row.days,
      whatsapp: row.whatsapp,
    }));

  return [...inquiries, ...notes, ...noVisit];
}
