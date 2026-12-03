export type ClientLink = { id: string; name: string };

export type TodaySession = {
  id: string;
  client: ClientLink;
  therapy: string | null;
  modality: "presencial" | "online";
};

export type TodoItem =
  | { kind: "inquiries"; count: number }
  | { kind: "notes"; sessionId: string; client: ClientLink; date: string; therapy: string | null }
  | { kind: "no-visit"; client: ClientLink; days: number; whatsapp: string | null };

export type ClientToContact = { client: ClientLink; days: number; whatsapp: string | null };

export type HomeStats = {
  sessionsThisMonth: number;
  newClientsThisMonth: number;
  activeClients: number;
  toContact: ClientToContact[];
  satisfaction: {
    count: number;
    average: number | null;
    latestComments: { id: string; client: ClientLink; score: number; comment: string }[];
  };
  topTherapies: { label: string; count: number }[];
  topCities: { label: string; count: number }[];
};

export type HomeData = {
  todaySessions: TodaySession[];
  todo: TodoItem[];
  stats: HomeStats;
};
