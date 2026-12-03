import assert from "node:assert/strict";
import { test } from "vitest";
import { countryCode, detectFormat, parseDate, parseImport, planImport } from "./import-clients";

const hotmartHeaders = [
  "Nombre del Producto",
  "Transacción",
  "Moneda de compra",
  "Número de la Cuota",
  "Fecha de venta",
  "Estatus",
  "Nombre",
  "Email",
  "Teléfono",
  "Ciudad",
  "Comunidad Autónoma/Departamento/Estado/Provincia/Región",
  "País",
  "Origen",
  "Forma de pago",
  "Precio Total",
  "Cupón",
  "Facturación bruta ",
];
const sale = (tx: string, email: string, extra: Record<string, unknown> = {}) => {
  const base: Record<string, unknown> = {
    "Nombre del Producto": "Sesión Prueba 🌟",
    Transacción: tx,
    "Moneda de compra": "MXN",
    "Número de la Cuota": "1",
    "Fecha de venta": "07/11/2026 10:06:06",
    Estatus: "Completo",
    Nombre: "Ana Pérez",
    Email: email,
    Teléfono: "5215550000000",
    Ciudad: "",
    "Comunidad Autónoma/Departamento/Estado/Provincia/Región": "Jalisco",
    País: "México",
    Origen: "fbk",
    "Forma de pago": "PayPal",
    "Precio Total": 1286.13,
    Cupón: "X10",
    "Facturación bruta ": 25.48,
    ...extra,
  };
  return hotmartHeaders.map((h) => base[h]);
};

test("detecta formato por encabezados", () => {
  assert.equal(detectFormat(hotmartHeaders), "hotmart");
  assert.equal(detectFormat(["Nombre", "Teléfono", "Etiquetas"]), "plantilla");
  assert.equal(detectFormat(["foo", "bar"]), null);
});

test("Hotmart: agrupa compras por email, ignora repetidas y no completadas", () => {
  const r = parseImport([
    hotmartHeaders,
    sale("HP1", "Ana@Mail.com "),
    sale("HP2", "ana@mail.com", { "Fecha de venta": "01/12/2026 09:00:00" }),
    sale("HP2", "ana@mail.com"),
    sale("HP3", "otro@mail.com", { Estatus: "Reembolsado" }),
    [],
  ]);
  assert.equal(r.format, "hotmart");
  assert.equal(r.clients.length, 1);
  const [c] = r.clients;
  assert.equal(c.email, "ana@mail.com");
  assert.equal(c.phone, "+5215550000000");
  assert.equal(c.country, "MX");
  assert.equal(c.referral_source, "hotmart");
  assert.deepEqual(c.tags, ["Sesión Prueba"]);
  assert.equal(c.purchases.length, 2);
  assert.deepEqual(
    { ...c.purchases[0] },
    {
      source: "hotmart",
      external_id: "HP1",
      product_label: "Sesión Prueba",
      purchased_at: "2026-11-07T10:06:06-03:00",
      amount_usd: 25.48,
      paid_currency: "MXN",
      paid_amount: 1286.13,
      payment_method: "PayPal",
      installments: 1,
      coupon: "X10",
      campaign: "fbk",
    },
  );
  assert.equal(r.issues.length, 2);
});

test("plantilla: valida, normaliza y avisa en castellano", () => {
  const r = parseImport([
    [
      "Nombre",
      "Teléfono",
      "Email",
      "País",
      "Ciudad",
      "Cómo me conoció",
      "Primera visita",
      "Etiquetas",
      "Notas",
    ],
    [
      "Luis",
      "099 123 456",
      "",
      "Uruguay",
      "Montevideo",
      "Instagram",
      "15/03/2025",
      "Reiki, presencial, Reiki",
      "",
    ],
    ["Sin contacto", "", "", "", "", "", "", "", ""],
    ["", "099", "", "", "", "", "", "", ""],
    ["Marta", "", "malmail", "Narnia", "", "boca a boca", "31/02/2025", "", "hola"],
    ["Marta B", "", "m@x.com", "es", "", "", "2025-01-02", "", ""],
  ]);
  assert.equal(r.format, "plantilla");
  assert.deepEqual(
    r.clients.map((c) => c.full_name),
    ["Luis", "Marta B"],
  );
  assert.deepEqual(r.clients[0].tags, ["Reiki", "presencial"]);
  assert.equal(r.clients[0].first_visit_date, "2025-03-15");
  assert.equal(r.clients[0].referral_source, "instagram");
  assert.equal(r.clients[1].country, "ES");
  assert.equal(r.issues.length, 3);
});

test("fechas y países", () => {
  assert.equal(parseDate(45366, false), "2024-03-15");
  assert.equal(parseDate("29/02/2025", false), null);
  assert.equal(countryCode("España"), "ES");
  assert.equal(countryCode("estados unidos"), "US");
});

test("planImport cruza por email y luego por teléfono", () => {
  const { clients } = parseImport([
    ["nombre", "telefono", "email"],
    ["A", "", "a@x.com"],
    ["B", "099123456", ""],
    ["C", "", "c@x.com"],
  ]);
  const plan = planImport(clients, [
    { id: "1", email: "A@x.com", phone_wa: null },
    { id: "2", email: null, phone_wa: "59899123456" },
  ]);
  assert.deepEqual(
    plan.update.map((u) => u.id),
    ["1", "2"],
  );
  assert.deepEqual(
    plan.create.map((c) => c.full_name),
    ["C"],
  );
});

test("fillPatch no pisa datos y suma etiquetas", async () => {
  const { fillPatch, clientKey } = await import("./import-clients");
  const current = {
    phone: "099",
    email: null,
    country: null,
    region: null,
    city: "Mvd",
    referral_source: null,
    acquisition_campaign: null,
    first_visit_date: "2025-05-01",
    notes: null,
    tags: ["Reiki"],
  };
  const [incoming] = parseImport([
    ["nombre", "telefono", "email", "ciudad", "primera_visita", "etiquetas"],
    ["X", "091", "x@y.com", "Salto", "01/01/2025", "Reiki, Tarot"],
  ]).clients;
  assert.deepEqual(fillPatch(current, incoming), {
    email: "x@y.com",
    first_visit_date: "2025-01-01",
    tags: ["Reiki", "Tarot"],
  });
  assert.deepEqual(
    fillPatch(
      { ...current, email: "x@y.com", first_visit_date: "2025-01-01", tags: ["Reiki", "Tarot"] },
      incoming,
    ),
    {},
  );
  assert.equal(clientKey({ email: "A@B.com" }), "e:a@b.com");
  assert.equal(clientKey({ email: null, phone: "099123456" }), "t:59899123456");
});

test("CSV, plantilla y compactar columnas de Hotmart", async () => {
  const { parseCsv, templateCsv, compactRows } = await import("./import-clients");
  assert.deepEqual(parseCsv('﻿a;b\r\n"x;1";"di ""hola"""\n'), [
    ["a", "b"],
    ["x;1", 'di "hola"'],
  ]);
  assert.deepEqual(parseCsv("a,b\n1,2"), [
    ["a", "b"],
    ["1", "2"],
  ]);
  const t = parseImport(parseCsv(templateCsv()));
  assert.equal(t.format, "plantilla");
  assert.equal(t.clients.length, 1);
  const rows = [
    [...hotmartHeaders, "Basura"],
    [...sale("HP9", "z@z.com"), "x"],
  ];
  const compact = compactRows(rows);
  assert.equal(compact[0].includes("Basura"), false);
  assert.deepEqual(parseImport(compact).clients, parseImport(rows).clients);
});
