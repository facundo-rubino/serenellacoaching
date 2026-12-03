export type AgendaSession = {
  id: string;
  client_id: string;
  therapy_label: string | null;
  session_date: string;
  modality: "presencial" | "online";
  paid: boolean;
  clients: { full_name: string } | null;
};

export type AgendaDay = {
  date: string;
  label: string;
  sessions: AgendaSession[];
};
