// Stand-in for Supabase's REST API (PostgREST) used only by the e2e tests, so they run
// offline and never touch real client data. Run: node e2e/fake-supabase.mjs [port]
import { createServer } from "node:http";

const port = Number(process.argv[2] ?? 54329);

export const fixtures = {
  intakeToken: "3f0c7a52-4d1e-4b8a-9a63-0f1e2d3c4b5a",
  surveyToken: "8b9d2c41-6e3f-4a7b-9c1d-2e4f6a8b0c1d",
  courseId: "22222222-2222-4222-8222-222222222222",
  adminId: "44444444-4444-4444-8444-444444444444",
};

// Test admin for the admin e2e: signed in with Google and with a verified second factor.
// e2e/admin-session.ts builds the matching session cookie.
const adminUser = {
  id: fixtures.adminId,
  aud: "authenticated",
  role: "authenticated",
  email: "admin@example.com",
  app_metadata: { provider: "google", providers: ["google"] },
  user_metadata: {},
  factors: [{ id: "f1", factor_type: "totp", status: "verified" }],
  created_at: "2026-01-01T00:00:00Z",
};

const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Montevideo" }).format(new Date());

const tables = {
  site_settings: () => ({
    name: "SerenellaCoaching",
    title: "SerenellaCoaching | Mindfulness y gestión emocional",
    description: "Sitio de prueba",
    analytics_id: null,
    metadata_base: "https://serenellacoaching.com",
    logo_url: null,
    favicon_url: null,
  }),
  navigation_items: () => [
    { id: "n1", label: "Inicio", href: "/#inicio" },
    { id: "n2", label: "Terapias", href: "/#terapias" },
    { id: "n3", label: "Contacto", href: "/#contacto" },
    // Must never be rendered (spec 008, unsafe URL from the database).
    { id: "n4", label: "Malicioso", href: "javascript:alert(1)" },
  ],
  contact_settings: () => ({
    email: "hola@example.com",
    phone: "+598 99 000 000",
    address: "Parque Posadas, Montevideo",
    map_embed_url: "https://maps.google.com/maps?q=parque%20posadas&output=embed",
  }),
  social_links: () => [{ id: "s1", label: "Instagram", href: "https://www.instagram.com/x/" }],
  content_items: (url) =>
    url.includes("type=eq.course")
      ? [
          {
            id: fixtures.courseId,
            type: "course",
            slug: "curso-de-prueba",
            title: "Curso de prueba",
            summary: "Un curso para los tests.",
            meta: "8 semanas",
            image_url: "/assets/img/hero-bg.jpg",
            image_alt: "Foto del curso",
            content_blocks: [],
          },
        ]
      : [
          {
            id: "11111111-1111-4111-8111-111111111111",
            type: "therapy",
            slug: "terapia-de-prueba",
            title: "Terapia de prueba",
            summary: "Una terapia para los tests.",
            meta: null,
            image_url: "/assets/img/hero-bg.jpg",
            image_alt: "Foto de la terapia",
            content_blocks: [
              {
                id: "b1",
                block_type: "heading",
                content: "Cómo es",
                image_url: null,
                image_alt: null,
              },
              {
                id: "b2",
                block_type: "paragraph",
                content: "Un encuentro de una hora.",
                image_url: null,
                image_alt: null,
              },
            ],
          },
        ],
  faq_items: () => [{ id: "f1", question: "¿Qué es Mindfulness?", answer: "Atención plena." }],
  pages: () => null,
  profiles: () => ({
    id: fixtures.adminId,
    email: adminUser.email,
    display_name: "Serenella",
    role: "owner",
  }),
  clients: () => [
    {
      id: "55555555-5555-4555-8555-555555555555",
      first_name: "Ana",
      last_name: "Pérez",
      full_name: "Ana Pérez",
      email: "ana@example.com",
      phone: "099 000 000",
      city: "Montevideo",
      created_at: "2026-11-01T10:00:00Z",
      archived_at: null,
      tags: ["Reiki"],
      intake_token: "77777777-7777-4777-8777-777777777777",
      intake_completed_at: null,
      consent_at: "2026-11-01T10:00:00Z",
      marketing_consent_at: null,
      marketing_opt_out_at: null,
      whatsapp_opt_out: false,
      phone_wa: null,
      country: "UY",
      region: null,
      area: null,
      birth_date: null,
      referral_source: "instagram",
      referred_by: null,
      first_visit_date: null,
      notes: null,
      acquisition_campaign: null,
      updated_at: "2026-11-01T10:00:00Z",
    },
    {
      id: "66666666-6666-4666-8666-666666666666",
      first_name: "Luis",
      last_name: "Gómez",
      full_name: "Luis Gómez",
      email: null,
      phone: null,
      city: "Montevideo",
      created_at: "2026-01-10T10:00:00Z",
      archived_at: null,
      tags: [],
      intake_token: "77777777-7777-4777-8777-777777777777",
      intake_completed_at: null,
      consent_at: "2026-11-01T10:00:00Z",
      marketing_consent_at: null,
      marketing_opt_out_at: null,
      whatsapp_opt_out: false,
      phone_wa: null,
      country: "UY",
      region: null,
      area: null,
      birth_date: null,
      referral_source: "instagram",
      referred_by: null,
      first_visit_date: null,
      notes: null,
      acquisition_campaign: null,
      updated_at: "2026-11-01T10:00:00Z",
    },
  ],
  inquiries: () => [
    {
      id: "77777777-7777-4777-8777-777777777771",
      kind: "curso",
      course_label: "Reiki nivel 1",
      full_name: "Marta Silva",
      phone: "098 111 222",
      email: "marta@example.com",
      message: "Hola, ¿cuándo empieza el próximo curso?",
      client_id: null,
      handled_at: null,
      created_at: "2026-12-01T13:00:00Z",
    },
    {
      id: "77777777-7777-4777-8777-777777777772",
      kind: "whatsapp",
      course_label: null,
      full_name: "Ana Pérez",
      phone: "099 000 000",
      email: null,
      message: "¿Tenés lugar la semana que viene?",
      client_id: "55555555-5555-4555-8555-555555555555",
      handled_at: "2026-11-20T15:00:00Z",
      created_at: "2026-11-20T12:00:00Z",
    },
  ],
  whatsapp_settings: () => [
    {
      ficha_enabled: true,
      encuesta_enabled: true,
      acuse_enabled: false,
      alerta_enabled: false,
      alert_phone: null,
    },
  ],
  client_summary: () => [
    { client_id: "55555555-5555-4555-8555-555555555555", days_since_last: 23, sessions_count: 4 },
    { client_id: "66666666-6666-4666-8666-666666666666", days_since_last: 140, sessions_count: 2 },
  ],
  // The start screen asks for today's sessions (session_date=eq.) and recent ones without
  // notes (notes.is.null); any other query gets none.
  client_sessions: (url) => {
    const ana = { id: "55555555-5555-4555-8555-555555555555", full_name: "Ana Pérez" };
    if (url.includes("session_date=eq.")) {
      return [{ id: "s-today", therapy_label: "Reiki", modality: "presencial", clients: ana }];
    }
    if (url.includes("notes.is.null")) {
      const date = new Date(Date.now() - 3 * 86_400_000).toISOString().slice(0, 10);
      return [{ id: "s-notes", session_date: date, therapy_label: "Mindfulness", clients: ana }];
    }
    if (url.includes("client_id=eq.")) {
      return [
        {
          id: "s-history",
          client_id: ana.id,
          therapy_id: null,
          therapy_label: "Reiki",
          session_date: "2026-11-10",
          modality: "presencial",
          amount: 1500,
          paid: true,
          notes: "Llegó cansada; trabajamos respiración.",
          survey_token: "88888888-8888-4888-8888-888888888888",
          survey_score: 5,
          survey_comment: "Salí renovada.",
          survey_answered_at: "2026-11-11T10:00:00Z",
        },
      ];
    }
    if (url.includes("limit=50")) {
      // The agenda: today's session and an older unpaid one.
      const luis = { full_name: "Luis Gómez" };
      return [
        {
          id: "s-today",
          client_id: ana.id,
          therapy_label: "Reiki",
          session_date: today(),
          modality: "presencial",
          paid: true,
          clients: { full_name: ana.full_name },
        },
        {
          id: "s-old",
          client_id: "66666666-6666-4666-8666-666666666666",
          therapy_label: null,
          session_date: "2026-07-15",
          modality: "online",
          paid: false,
          clients: luis,
        },
      ];
    }
    return [];
  },
};

// Admin tables without fixtures answer as empty, like a new installation.
const emptyTables = new Set([
  "client_purchases",
  "content_blocks",
  "media_assets",
  "page_sections",
  "whatsapp_messages",
]);

const submissions = [];
const quota = {};

const rpc = {
  consume_form_quota: ({ p_form, p_client_hash }) => {
    const key = `${p_form}:${p_client_hash}`;
    quota[key] = (quota[key] ?? 0) + 1;
    return quota[key] <= 5;
  },
  submit_inquiry: (args) => {
    submissions.push({ form: "inquiry", ...args });
    return "33333333-3333-4333-8333-333333333333";
  },
  get_intake: ({ p_token }) =>
    p_token === fixtures.intakeToken ? [{ first_name: "Ana", completed: false }] : [],
  submit_intake: (args) => {
    submissions.push({ form: "intake", ...args });
    return true;
  },
  get_survey: ({ p_token }) =>
    p_token === fixtures.surveyToken
      ? [{ first_name: "Ana", therapy: "Reiki", session_date: "2026-12-01", answered: false }]
      : [],
  submit_survey: (args) => {
    submissions.push({ form: "survey", ...args });
    return true;
  },
};

function readBody(req) {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => resolve(body ? JSON.parse(body) : {}));
  });
}

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

createServer(async (req, res) => {
  const url = req.url ?? "/";
  if (url === "/__submissions") return send(res, 200, submissions);
  if (url === "/__reset") {
    submissions.length = 0;
    for (const key of Object.keys(quota)) delete quota[key];
    return send(res, 200, { ok: true });
  }

  if (url.startsWith("/auth/v1/user")) return send(res, 200, adminUser);
  if (url.startsWith("/auth/v1/logout")) return res.writeHead(204).end();

  const fn = url.match(/^\/rest\/v1\/rpc\/([a-z_]+)/)?.[1];
  if (fn) {
    if (!rpc[fn]) return send(res, 404, { code: "PGRST202", message: "function not found" });
    return send(res, 200, rpc[fn](await readBody(req)));
  }

  const table = url.match(/^\/rest\/v1\/([a-z_]+)/)?.[1];
  const wantsObject = (req.headers.accept ?? "").includes("vnd.pgrst.object");
  if (table && tables[table]) {
    let rows = tables[table](url);
    // maybeSingle() filters client-side, so honour the id filter.
    const id = url.match(/[?&]id=eq\.([^&]+)/)?.[1];
    if (id && Array.isArray(rows)) rows = rows.filter((row) => row.id === decodeURIComponent(id));
    return send(res, 200, wantsObject && Array.isArray(rows) ? rows[0] : rows);
  }
  if (table && emptyTables.has(table)) {
    res.setHeader("content-range", "*/0");
    return wantsObject
      ? send(res, 406, { code: "PGRST116", message: "no rows" })
      : send(res, 200, []);
  }
  return send(res, 404, { code: "42P01", message: "not found" });
}).listen(port, "127.0.0.1", () => console.log(`fake supabase listening on ${port}`));
