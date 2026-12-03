import type { SupabaseClient } from "@supabase/supabase-js";
import { buildTodo, type HomeData } from "@/features/admin-home";
import { localDate, localDateDaysAgo } from "@/shared/lib/dates";
import { listClientSummaries, whatsappUrl } from "./clients";
import { recontactMessage } from "./messages";
import { topCounts } from "./session-summary";
import type { ClientRow } from "./types";

export const RECONTACT_DAYS = 60;
/** Sessions older than this without notes stop showing in "Para hacer". */
const NOTES_WINDOW_DAYS = 30;

type ClientRef = { id: string; full_name: string };
const link = (client: ClientRef) => ({ id: client.id, name: client.full_name });

// Supabase's nested `clients(...)` can come as an object or a one-item array.
const one = <T>(value: T | T[] | null) => (Array.isArray(value) ? value[0] : value) ?? null;

export async function getHomeData(supabase: SupabaseClient): Promise<HomeData> {
  const today = localDate();
  const monthStart = `${today.slice(0, 7)}-01`;
  const surveysSince = new Date(Date.now() - 90 * 86_400_000).toISOString();

  const [
    monthSessions,
    clientsResult,
    summaries,
    pendingInquiries,
    surveys,
    todayResult,
    noNotesResult,
  ] = await Promise.all([
    supabase.from("client_sessions").select("therapy_label").gte("session_date", monthStart),
    supabase
      .from("clients")
      .select("id,full_name,phone,city,created_at")
      .is("archived_at", null)
      .returns<Pick<ClientRow, "id" | "full_name" | "phone" | "city" | "created_at">[]>(),
    listClientSummaries(supabase),
    supabase.from("inquiries").select("id", { count: "exact", head: true }).is("handled_at", null),
    supabase
      .from("client_sessions")
      .select("id,survey_score,survey_comment,survey_answered_at,clients(id,full_name)")
      .gte("survey_answered_at", surveysSince)
      .order("survey_answered_at", { ascending: false })
      .returns<
        {
          id: string;
          survey_score: number;
          survey_comment: string | null;
          clients: ClientRef | ClientRef[] | null;
        }[]
      >(),
    supabase
      .from("client_sessions")
      .select("id,therapy_label,modality,clients(id,full_name)")
      .eq("session_date", today)
      .order("created_at")
      .returns<
        {
          id: string;
          therapy_label: string | null;
          modality: "presencial" | "online";
          clients: ClientRef | ClientRef[] | null;
        }[]
      >(),
    supabase
      .from("client_sessions")
      .select("id,session_date,therapy_label,clients(id,full_name)")
      .lt("session_date", today)
      .gte("session_date", localDateDaysAgo(NOTES_WINDOW_DAYS))
      .or("notes.is.null,notes.eq.")
      .order("session_date", { ascending: false })
      .limit(20)
      .returns<
        {
          id: string;
          session_date: string;
          therapy_label: string | null;
          clients: ClientRef | ClientRef[] | null;
        }[]
      >(),
  ]);

  for (const result of [monthSessions, clientsResult, pendingInquiries, surveys, todayResult]) {
    if (result.error) throw result.error;
  }
  if (noNotesResult.error) throw noNotesResult.error;

  const clients = clientsResult.data ?? [];
  const sessions = monthSessions.data ?? [];
  const answers = surveys.data ?? [];
  const daysSince = (id: string) => summaries.get(id)?.days_since_last ?? null;
  const lastVisits = clients.map((client) => ({
    client: link(client),
    days: daysSince(client.id),
    whatsapp: whatsappUrl(client.phone, recontactMessage(client.full_name)),
  }));

  return {
    todaySessions: (todayResult.data ?? []).flatMap((row) => {
      const client = one(row.clients);
      return client
        ? [{ id: row.id, client: link(client), therapy: row.therapy_label, modality: row.modality }]
        : [];
    }),
    todo: buildTodo({
      pendingInquiries: pendingInquiries.count ?? 0,
      sessionsWithoutNotes: (noNotesResult.data ?? []).flatMap((row) => {
        const client = one(row.clients);
        return client
          ? [
              {
                id: row.id,
                client: link(client),
                date: row.session_date,
                therapy: row.therapy_label,
              },
            ]
          : [];
      }),
      lastVisits,
      recontactDays: RECONTACT_DAYS,
    }),
    stats: {
      sessionsThisMonth: sessions.length,
      newClientsThisMonth: clients.filter((client) => client.created_at.slice(0, 10) >= monthStart)
        .length,
      activeClients: lastVisits.filter((row) => row.days !== null && row.days <= RECONTACT_DAYS)
        .length,
      toContact: lastVisits
        .filter((row): row is typeof row & { days: number } => (row.days ?? 0) > RECONTACT_DAYS)
        .sort((a, b) => b.days - a.days)
        .slice(0, 5),
      satisfaction: {
        count: answers.length,
        average: answers.length
          ? answers.reduce((sum, row) => sum + row.survey_score, 0) / answers.length
          : null,
        latestComments: answers
          .flatMap((row) => {
            const client = one(row.clients);
            return client && row.survey_comment
              ? [
                  {
                    id: row.id,
                    client: link(client),
                    score: row.survey_score,
                    comment: row.survey_comment,
                  },
                ]
              : [];
          })
          .slice(0, 3),
      },
      topTherapies: topCounts(sessions.map((session) => session.therapy_label)),
      topCities: topCounts(clients.map((client) => client.city)),
    },
  };
}
