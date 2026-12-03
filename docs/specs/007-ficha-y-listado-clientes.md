# 007 – Ficha y listado de clientes (con base para marketing)

## Contexto: qué es el Excel que usa hoy

`Listado_pacientes_Cirugía_Hotmart.xlsx` no es una agenda de pacientes: es la **exportación de ventas de Hotmart** de un solo producto ("Sesión Cirugía Astral a Distancia"), vendido vía el afiliado/coproductor. 152 ventas (jun-2025 → nov-2026), 59 columnas, casi todas de facturación.

Hallazgos:

| Dato                                                     | Completo | Comentario                                                                     |
| -------------------------------------------------------- | -------- | ------------------------------------------------------------------------------ |
| Nombre, email, país, fecha de venta, transacción         | 100 %    | Base mínima confiable. El **email** es el identificador real (no el teléfono). |
| Teléfono                                                 | 39 %     | Sin código de área separado; formato internacional mezclado.                   |
| Estado/provincia                                         | 37 %     | Ciudad/dirección/CP ~19 %.                                                     |
| Documento (cédula)                                       | 26 %     | No lo necesitamos.                                                             |
| Origen (campaña de anuncio: `fbk`, `msjIG`, `img35Esp`…) | 15 %     | Útil para saber qué anuncio trae clientes.                                     |
| Instagram, barrio, clave, origen de checkout             | 0 %      | Vacías.                                                                        |

- **Clientes internacionales**: México 40, España 29, EE.UU. 28, Colombia 10, Chile 8… Uruguay casi no aparece. Hoy `clients.country` tiene default `'UY'` y `area`/`city` pensados para local → no sirve para esta base.
- **Compras repetidas**: 2 emails compraron más de una vez → la persona y la compra tienen que ser cosas separadas.
- **Moneda**: pagan en 13 monedas; lo comparable es lo que recibe en USD (≈ USD 3.750 en total).
- **Venta ≠ sesión**: la compra en Hotmart es un pago; la sesión a distancia se hace después. Hoy no hay forma de saber cuáles ya se hicieron.

## Objetivo

Una sola base de clientes que junte a quien viene presencial y a quien compra online, con lo justo para (1) atenderla bien y (2) a futuro hacer marketing por segmentos (reactivar, avisar de cursos, saber qué anuncio funciona).

## Qué guardamos y qué no

**Guardar (persona)**: nombre, email, teléfono (internacional), país, provincia/estado, ciudad, cómo llegó, campaña, primera fecha de contacto, consentimientos, etiquetas, notas.

**Guardar (compra)**: id de transacción, producto, fecha, monto recibido en USD, moneda y monto pagado, cupón, medio de pago, cuotas, campaña.

**No guardar** (minimización, datos sensibles): documento/cédula, dirección, código postal, depto, datos del productor/afiliado, códigos de afiliación/oferta, tasas de cambio, factura, transporte, columnas vacías.

## Modelo de datos

Migración `supabase/migrations/<fecha>_clients_marketing.sql`:

```sql
-- Persona
alter table public.clients
  alter column country drop default,               -- ISO-2: 'MX','ES','US','UY'…
  add column region text,                          -- estado/provincia
  add column acquisition_campaign text,            -- "Origen" de Hotmart / utm
  add column marketing_consent_at timestamptz,     -- distinto de consent_at (ficha)
  add column marketing_opt_out_at timestamptz,
  add column tags text[] not null default '{}';
-- ampliar referral_source: + 'hotmart', 'anuncio'
create unique index clients_email_uidx on public.clients (lower(email)) where email is not null;
create index clients_country_idx on public.clients (country);
create index clients_tags_idx on public.clients using gin (tags);

-- Compras (Hotmart u otras)
create table public.client_purchases (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  source text not null check (source in ('hotmart','directo')),
  external_id text,                                -- "Transacción" HP…
  product_label text not null,
  purchased_at timestamptz not null,
  amount_usd numeric(10,2),                        -- lo que recibe, comparable
  paid_currency text, paid_amount numeric(12,2),
  payment_method text, installments smallint, coupon text,
  campaign text,
  session_id uuid references public.client_sessions(id) on delete set null, -- sesión entregada
  created_at timestamptz not null default now(),
  unique (source, external_id)                     -- re-importar no duplica
);
-- RLS solo-admin igual que clients; revoke all from anon.
```

Vista `client_summary` (ya existe) se extiende con: `purchases_count`, `total_usd`, `last_purchase`, `pending_sessions` (compras sin `session_id`).

## UX

**Listado** (mobile first, una tarea: encontrar a alguien o un grupo):

- Buscador por nombre/email/teléfono.
- Cada fila: nombre, bandera/país, "última vez hace X", chip "Sesión pendiente" si pagó y no se hizo.
- Filtros simples con palabras de ella: _País_, _Cómo llegó_, _Sesión pendiente_, _No viene hace más de 3 meses_, _Etiqueta_.
- Botón "Copiar emails" / "Exportar" del grupo filtrado (solo los que aceptaron novedades).

**Ficha** (secciones plegables):

1. Datos de contacto (botones WhatsApp / email).
2. Historial: compras y sesiones en una sola línea de tiempo; en compras sin sesión, botón "Marcar sesión hecha".
3. Cómo llegó y campaña.
4. Etiquetas (texto libre con sugerencias: "Cirugía astral", "Curso X"…).
5. Notas privadas.
6. "Acepta recibir novedades" (sí/no + fecha).

## Importación (la hace Serenella, desde el admin)

Reemplaza la idea de script de la spec 004. Pantalla "Subir clientes desde un archivo":

1. Sube `.xlsx` o `.csv` (se lee en el navegador con SheetJS; el archivo no se guarda).
2. Se detecta el formato por los encabezados:
   - **Hotmart** → mapeo fijo (crea cliente + compra).
   - **Plantilla de Serenella** (descargable desde la misma pantalla): `nombre, telefono, email, pais, ciudad, como_me_conocio, primera_visita, etiquetas, notas` → para cargar de una sola vez a los presenciales.
   - Otro → error claro: "Este archivo no lo reconozco, usá la plantilla".
3. Vista previa en palabras simples: "Se van a agregar 120 clientes nuevos, se completan 3 que ya tenías, 2 filas tienen problemas (ver)".
4. Confirmar → server action con `zod`, por lotes; cliente se busca por email y luego teléfono, no pisa datos existentes; compras idempotentes por `unique(source, external_id)`. Se etiqueta con el nombre del producto.

A futuro (fuera de alcance): webhook de Hotmart para que cada venta entre sola, sin archivo.

## Privacidad / marketing

- Compradores de Hotmart **no** dieron consentimiento a Serenella para marketing: importan con `marketing_consent_at = null`. Hay 29 en España (RGPD): no se les manda nada promocional hasta que acepten (p.ej. casilla en la ficha de admisión o en la encuesta post-sesión).
- Exportar/copiar emails solo incluye `marketing_consent_at not null and marketing_opt_out_at is null`.
- Nada de esto en rutas públicas ni logs.

## Fuera de alcance

Envío de campañas/newsletter, integración automática con la API/webhook de Hotmart, métricas de anuncios, multimoneda en reportes.

## Criterios de aceptación

- Importar el Excel dos veces deja 150 clientes y 152 compras (sin duplicados).
- El listado filtra por país y por "Sesión pendiente" en mobile.
- La ficha muestra compras y sesiones juntas y permite marcar una sesión como hecha.
- Exportar un grupo nunca incluye clientes sin consentimiento de marketing.

## Respuestas de Serenella

1. Las sesiones de Hotmart ya están hechas → importar con sesión realizada (crear `client_sessions` online con fecha de compra y vincular `session_id`).
2. Venderá cursos a futuro → `client_purchases.product_label` + etiqueta por producto cubren cursos sin cambios.
3. Los presenciales los carga a mano → plantilla descargable + importador (no uno por uno).
4. Etiquetas: pendiente de definir con ella. No usar etiquetas de salud ("ansiedad", "duelo"): son datos sensibles; van en notas.
