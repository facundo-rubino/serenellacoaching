// Spec 007: lógica pura del importador de clientes (sin I/O). El archivo se lee en el
// navegador (SheetJS) y llega acá como filas; el resultado se valida de nuevo en el server action.
import { waPhone } from "./phone";

export type ImportFormat = "hotmart" | "plantilla";

export type ImportPurchase = {
  source: "hotmart";
  external_id: string;
  product_label: string;
  purchased_at: string;
  amount_usd: number | null;
  paid_currency: string | null;
  paid_amount: number | null;
  payment_method: string | null;
  installments: number | null;
  coupon: string | null;
  campaign: string | null;
};

export type ImportClient = {
  row: number; // primera fila de la planilla (1 = encabezado)
  full_name: string;
  email: string | null;
  phone: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  referral_source: string | null;
  acquisition_campaign: string | null;
  first_visit_date: string | null;
  tags: string[];
  notes: string | null;
  purchases: ImportPurchase[];
};

export type ImportIssue = { row: number; message: string };

export type ParsedImport = {
  format: ImportFormat | null;
  clients: ImportClient[];
  issues: ImportIssue[];
};

export const templateHeaders = [
  "nombre",
  "telefono",
  "email",
  "pais",
  "ciudad",
  "como_me_conocio",
  "primera_visita",
  "etiquetas",
  "notas",
] as const;

const hotmartRequired = ["Transacción", "Nombre del Producto", "Fecha de venta", "Nombre", "Email"];
const hotmartUsed = new Set([
  ...hotmartRequired,
  "Estatus",
  "Teléfono",
  "País",
  "Comunidad Autónoma/Departamento/Estado/Provincia/Región",
  "Ciudad",
  "Origen",
  "Moneda de compra",
  "Facturación bruta",
  "Precio Total",
  "Forma de pago",
  "Número de la Cuota",
  "Cupón",
]);

const referralLabels: Record<string, string> = {
  recomendacion: "recomendacion",
  instagram: "instagram",
  facebook: "facebook",
  google: "google",
  "sitio web": "sitio_web",
  web: "sitio_web",
  hotmart: "hotmart",
  anuncio: "anuncio",
  otro: "otro",
};

const countries: Record<string, string> = {
  uruguay: "UY",
  argentina: "AR",
  brasil: "BR",
  chile: "CL",
  paraguay: "PY",
  bolivia: "BO",
  peru: "PE",
  ecuador: "EC",
  colombia: "CO",
  venezuela: "VE",
  mexico: "MX",
  panama: "PA",
  "costa rica": "CR",
  guatemala: "GT",
  honduras: "HN",
  "el salvador": "SV",
  nicaragua: "NI",
  "republica dominicana": "DO",
  cuba: "CU",
  "puerto rico": "PR",
  espana: "ES",
  portugal: "PT",
  "estados unidos": "US",
  canada: "CA",
  francia: "FR",
  italia: "IT",
  alemania: "DE",
  "reino unido": "GB",
  suiza: "CH",
  belgica: "BE",
  "paises bajos": "NL",
  irlanda: "IE",
  andorra: "AD",
  australia: "AU",
  eslovenia: "SI",
  finlandia: "FI",
  luxemburgo: "LU",
  suecia: "SE",
  noruega: "NO",
  dinamarca: "DK",
  austria: "AT",
  grecia: "GR",
  polonia: "PL",
  israel: "IL",
  japon: "JP",
};

const plain = (v: string) => v.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

function text(v: unknown, max = 200): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/\s+/g, " ").trim();
  return s ? s.slice(0, max) : null;
}

function num(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const s = text(v);
  if (!s) return null;
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export function normalizeEmail(v: unknown): string | null {
  const s = text(v)?.toLowerCase() ?? null;
  return s && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : null;
}

export function countryCode(v: unknown): string | null {
  const s = text(v);
  if (!s) return null;
  if (/^[A-Za-z]{2}$/.test(s)) return s.toUpperCase();
  return countries[plain(s)] ?? null;
}

// "dd/mm/yyyy[ hh:mm[:ss]]", "yyyy-mm-dd" o número de serie de Excel → ISO.
// Las fechas de Hotmart vienen en hora de Brasilia (-03:00), igual que Uruguay.
export function parseDate(v: unknown, withTime: boolean): string | null {
  let y: number,
    mo: number,
    d: number,
    h = 12,
    mi = 0,
    se = 0;
  if (typeof v === "number" && v > 20000 && v < 80000) {
    const date = new Date(Math.round((v - 25569) * 86400000));
    [y, mo, d] = [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()];
  } else {
    const s = text(v);
    if (!s) return null;
    const dmy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (dmy) {
      [d, mo, y] = [+dmy[1], +dmy[2], +dmy[3]];
      if (dmy[4]) [h, mi, se] = [+dmy[4], +dmy[5], +(dmy[6] ?? 0)];
    } else if (iso) [y, mo, d] = [+iso[1], +iso[2], +iso[3]];
    else return null;
  }
  const check = new Date(Date.UTC(y, mo - 1, d));
  if (check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d || y < 1900 || y > 2100)
    return null;
  const p = (n: number) => String(n).padStart(2, "0");
  const day = `${y}-${p(mo)}-${p(d)}`;
  return withTime ? `${day}T${p(h)}:${p(mi)}:${p(se)}-03:00` : day;
}

function phoneFrom(v: unknown, international: boolean): string | null {
  const s = text(v, 40);
  if (!s) return null;
  const digits = s.replace(/\D/g, "");
  if (digits.length < 6) return null;
  // Hotmart exporta solo dígitos con código de país: agregamos "+" para que no se lea como uruguayo.
  return international && !s.startsWith("+") ? `+${digits}` : s;
}

function tagsFrom(v: unknown): string[] {
  const s = text(v, 1000);
  if (!s) return [];
  return [
    ...new Set(
      s
        .split(/[,;]/)
        .map((t) => t.trim().slice(0, 40))
        .filter(Boolean),
    ),
  ];
}

export function detectFormat(headers: unknown[]): ImportFormat | null {
  const names = headers.map((h) => text(h) ?? "");
  if (hotmartRequired.every((h) => names.includes(h))) return "hotmart";
  const lower = names.map(plain);
  if (lower.includes("nombre") && (lower.includes("telefono") || lower.includes("email")))
    return "plantilla";
  return null;
}

function mergeInto(target: ImportClient, extra: ImportClient) {
  for (const key of [
    "phone",
    "country",
    "region",
    "city",
    "referral_source",
    "acquisition_campaign",
    "first_visit_date",
    "notes",
  ] as const) {
    target[key] ??= extra[key];
  }
  target.tags = [...new Set([...target.tags, ...extra.tags])];
  target.purchases.push(...extra.purchases);
}

export function parseImport(rows: unknown[][]): ParsedImport {
  const [headers = [], ...body] = rows;
  const format = detectFormat(headers);
  const issues: ImportIssue[] = [];
  if (!format)
    return {
      format,
      clients: [],
      issues: [
        {
          row: 1,
          message: "No reconozco este archivo. Usá la plantilla o la exportación de Hotmart.",
        },
      ],
    };

  const index = new Map<string, number>();
  headers.forEach((h, i) => {
    const key = format === "hotmart" ? (text(h) ?? "") : plain(text(h) ?? "").replace(/\s+/g, "_");
    if (!index.has(key)) index.set(key, i); // Hotmart repite algunos encabezados: vale el primero.
  });
  const seenTx = new Set<string>();
  const byKey = new Map<string, ImportClient>();
  const clients: ImportClient[] = [];

  body.forEach((cells, i) => {
    const row = i + 2;
    const get = (name: string) => cells[index.get(name) ?? -1];
    if (cells.every((c) => text(c) === null)) return;

    let client: ImportClient | null;
    if (format === "hotmart") client = hotmartRow(get, row, issues, seenTx);
    else client = templateRow(get, row, issues);
    if (!client) return;

    const key = client.email ?? waPhone(client.phone) ?? `fila-${row}`;
    const existing = byKey.get(key);
    if (existing) mergeInto(existing, client);
    else {
      byKey.set(key, client);
      clients.push(client);
    }
  });

  return { format, clients, issues };
}

type Getter = (name: string) => unknown;

function hotmartRow(
  get: Getter,
  row: number,
  issues: ImportIssue[],
  seenTx: Set<string>,
): ImportClient | null {
  const status = text(get("Estatus"));
  if (status && plain(status) !== "completo" && plain(status) !== "aprobado") {
    issues.push({ row, message: `Venta no completada (${status}), no se importa.` });
    return null;
  }
  const name = text(get("Nombre"), 120);
  const email = normalizeEmail(get("Email"));
  const tx = text(get("Transacción"), 80);
  const product =
    text(get("Nombre del Producto"))
      ?.replace(/\p{Extended_Pictographic}/gu, "")
      .trim() ?? null;
  const purchasedAt = parseDate(get("Fecha de venta"), true);
  if (!name || !email || !tx || !product || !purchasedAt) {
    issues.push({ row, message: "Falta nombre, email, producto, fecha o número de venta." });
    return null;
  }
  if (seenTx.has(tx)) {
    issues.push({ row, message: "Venta repetida en el archivo." });
    return null;
  }
  seenTx.add(tx);
  const campaign = text(get("Origen"), 120);
  const currency = text(get("Moneda de compra"))?.toUpperCase() ?? null;
  return {
    row,
    full_name: name,
    email,
    phone: phoneFrom(get("Teléfono"), true),
    country: countryCode(get("País")),
    region: text(get("Comunidad Autónoma/Departamento/Estado/Provincia/Región"), 120),
    city: text(get("Ciudad"), 120),
    referral_source: "hotmart",
    acquisition_campaign: campaign,
    first_visit_date: purchasedAt.slice(0, 10),
    tags: [product.slice(0, 40)],
    notes: null,
    purchases: [
      {
        source: "hotmart",
        external_id: tx,
        product_label: product,
        purchased_at: purchasedAt,
        amount_usd: num(get("Facturación bruta")),
        paid_currency: currency && /^[A-Z]{3}$/.test(currency) ? currency : null,
        paid_amount: num(get("Precio Total")),
        payment_method: text(get("Forma de pago"), 60),
        installments: num(get("Número de la Cuota")),
        coupon: text(get("Cupón"), 60),
        campaign,
      },
    ],
  };
}

function templateRow(get: Getter, row: number, issues: ImportIssue[]): ImportClient | null {
  const name = text(get("nombre"), 120);
  const rawEmail = text(get("email"));
  const email = normalizeEmail(rawEmail);
  const phone = phoneFrom(get("telefono"), false);
  if (!name) {
    issues.push({ row, message: "Falta el nombre." });
    return null;
  }
  if (!email && !phone) {
    issues.push({ row, message: `${name}: falta teléfono o email.` });
    return null;
  }
  if (rawEmail && !email)
    issues.push({ row, message: `${name}: el email no parece válido, se guarda sin email.` });
  const rawCountry = text(get("pais"));
  const country = countryCode(rawCountry);
  if (rawCountry && !country)
    issues.push({ row, message: `${name}: no reconozco el país "${rawCountry}".` });
  const rawSource = text(get("como_me_conocio"));
  const referral = rawSource ? (referralLabels[plain(rawSource)] ?? "otro") : null;
  const rawDate = get("primera_visita");
  const firstVisit = parseDate(rawDate, false);
  if (text(rawDate) && !firstVisit)
    issues.push({
      row,
      message: `${name}: la fecha de primera visita no se entiende (usá dd/mm/aaaa).`,
    });
  return {
    row,
    full_name: name,
    email,
    phone,
    country,
    region: null,
    city: text(get("ciudad"), 120),
    referral_source: referral,
    acquisition_campaign: null,
    first_visit_date: firstVisit,
    tags: tagsFrom(get("etiquetas")),
    notes: text(get("notas"), 4000),
    purchases: [],
  };
}

// Cruza con los clientes que ya existen: por email y, si no hay, por teléfono.
export type ExistingClient = { id: string; email: string | null; phone_wa: string | null };
export type ImportPlan = {
  create: ImportClient[];
  update: { id: string; client: ImportClient }[];
};

export function planImport(clients: ImportClient[], existing: ExistingClient[]): ImportPlan {
  const byEmail = new Map(
    existing.filter((c) => c.email).map((c) => [c.email!.toLowerCase(), c.id]),
  );
  const byPhone = new Map(existing.filter((c) => c.phone_wa).map((c) => [c.phone_wa!, c.id]));
  const plan: ImportPlan = { create: [], update: [] };
  for (const client of clients) {
    const id =
      (client.email && byEmail.get(client.email)) || byPhone.get(waPhone(client.phone) ?? "");
    if (id) plan.update.push({ id, client });
    else plan.create.push(client);
  }
  return plan;
}

// Datos que se completan en un cliente que ya existe: nunca pisa lo que hay, suma etiquetas.
export type ClientFillable = Pick<
  ImportClient,
  | "phone"
  | "email"
  | "country"
  | "region"
  | "city"
  | "referral_source"
  | "acquisition_campaign"
  | "first_visit_date"
  | "notes"
  | "tags"
>;

export function fillPatch(
  current: ClientFillable,
  incoming: ImportClient,
): Partial<ClientFillable> {
  const patch: Partial<ClientFillable> = {};
  for (const key of [
    "phone",
    "email",
    "country",
    "region",
    "city",
    "referral_source",
    "acquisition_campaign",
    "first_visit_date",
    "notes",
  ] as const) {
    if (current[key] == null && incoming[key] != null) patch[key] = incoming[key];
  }
  if (
    incoming.first_visit_date &&
    current.first_visit_date &&
    incoming.first_visit_date < current.first_visit_date
  ) {
    patch.first_visit_date = incoming.first_visit_date;
  }
  const tags = [...new Set([...(current.tags ?? []), ...incoming.tags])];
  if (tags.length !== (current.tags ?? []).length) patch.tags = tags;
  return patch;
}

export function clientKey(c: {
  email: string | null;
  phone?: string | null;
  phone_wa?: string | null;
}) {
  if (c.email) return `e:${c.email.toLowerCase()}`;
  const phone = c.phone_wa ?? waPhone(c.phone ?? null);
  return phone ? `t:${phone}` : null;
}

// Para no mandar al servidor las ~60 columnas de Hotmart (límite de 1 MB): deja solo las que se usan.
export function compactRows(rows: unknown[][]): unknown[][] {
  const [headers = []] = rows;
  if (detectFormat(headers) !== "hotmart") return rows;
  const keep = headers.flatMap((h, i) => (hotmartUsed.has(text(h) ?? "") ? [i] : []));
  return rows.map((r) => keep.map((i) => r[i] ?? null));
}

// CSV simple: detecta ";" o ",", respeta comillas y saca el BOM de Excel.
export function parseCsv(input: string): string[][] {
  const src = input.replace(/^\uFEFF/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const sep =
    (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export function templateCsv() {
  const example = [
    "Ana Pérez",
    "099 123 456",
    "ana@ejemplo.com",
    "Uruguay",
    "Montevideo",
    "Instagram",
    "15/03/2025",
    "Reiki, presencial",
    "",
  ];
  return "\uFEFF" + [templateHeaders, example].map((r) => r.join(";")).join("\r\n") + "\r\n";
}
