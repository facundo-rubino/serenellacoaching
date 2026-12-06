# 006 – WhatsApp automático (API oficial)

Estado: **en implementación** (2026-11-29). Sigue a la spec 005, que manda todo con links `wa.me` que ella envía a mano.

## Objetivo

Que los mensajes de rutina salgan solos desde el número de Serenella y que las respuestas queden en el CRM, sin que ella deje de usar WhatsApp Business en el celular.

## Decisiones propuestas

- **WhatsApp Cloud API de Meta, directo** (sin intermediarios tipo Twilio o 360dialog): sin costo extra por encima de lo que cobra Meta.
- **Coexistencia**: el mismo número sigue en la app WhatsApp Business del celular y además se conecta a la API. Lo que ella escribe a mano sigue siendo gratis; solo se cobran las plantillas enviadas por la API.
- **Costo**: Meta cobra por cada plantilla entregada, según la categoría (utility / marketing) y el país del destinatario. Las respuestas libres dentro de las 24 h desde el último mensaje del cliente no se cobran. Antes de activar, revisar las tarifas vigentes para Uruguay.
- **Envíos programados**: `pg_cron` + `pg_net` en Supabase llaman a una ruta protegida de la app. Hostinger no permite procesos en segundo plano.

## Automatizaciones elegidas (2026-11-29)

| # | Disparador | Mensaje | Plantilla de Meta | Cuándo |
| --- | --- | --- | --- | --- |
| 1 | Alta de un cliente con WhatsApp y sin ficha | Bienvenida + link de ficha | `ficha_admision` (utility) | al momento |
| 2 | Registro de una sesión (de hoy o de ayer) | Encuesta de satisfacción | `encuesta_sesion` (utility) | al día siguiente, 10:00 (Montevideo) |
| 6 | Consulta de contacto del sitio con WhatsApp | Acuse de recibo | `acuse_consulta` (utility) | al momento |
| 7 | Consulta por un curso con WhatsApp | Acuse + nombre del curso | `info_curso` (utility) | al momento |
| 8 | Mensaje entrante de un cliente | Queda en su ficha | — (gratis) | al momento |
| 9 | Mensaje entrante de un número desconocido | Entra como consulta "WhatsApp" | — (gratis) | al momento |
| 10 | Opinión de 3★ o menos | Aviso a Serenella | `alerta_opinion` (utility) | al momento |

Quedan para más adelante: "¿Cómo seguiste?", recontacto automático, cumpleaños y resumen diario. Los recordatorios de turnos necesitan una agenda y van en otra spec.

Textos propuestos para que Meta los apruebe (idioma `es`):

- `ficha_admision`: "Hola {{1}}! Soy Serenella 🌿 Para conocerte antes de nuestro encuentro, completá esta ficha cortita: {{2}}"
- `encuesta_sesion`: "Hola {{1}}! Gracias por el encuentro de ayer. Si tenés un minuto, me ayuda mucho saber cómo te sentiste: {{2}}"
- `acuse_consulta`: "Hola {{1}}! Recibí tu mensaje desde el sitio. Te respondo a la brevedad 🌿 Serenella"
- `info_curso`: "Hola {{1}}! Recibí tu consulta sobre {{2}}. Te escribo a la brevedad con todos los detalles 🌿 Serenella"
- `alerta_opinion`: "Nueva opinión de {{1}}: {{2}} de 5. Comentario: {{3}}"

## Diseño

- **Encolado por triggers de la base**: funciona igual entre por el admin, por los formularios o por el importador. Solo se encola si la automatización está activa en `whatsapp_settings`. Todas arrancan apagadas.
- **`whatsapp_outbox`**, con una clave única por (tipo, registro): cada mensaje sale una sola vez.
- **Cron**: `pg_cron` llama cada minuto a `POST /api/whatsapp/cron`. El secreto sale de Supabase Vault y no queda en el repo. Se toman los envíos con `for update skip locked`, y un envío con más de 48 h de atraso se descarta.
- **Antes de enviar** se revisa de nuevo: si la persona pidió no recibir (`whatsapp_opt_out`), si ya completó la ficha o si ya respondió la encuesta.
- **Teléfonos**: la columna generada `phone_wa` (solo dígitos, con 598 por defecto) permite cruzar los mensajes entrantes con clientes y consultas.
- **Escritura desde el servidor** (webhook y cron) con la `service_role` key, solo en el servidor (`server-only`).
- **Importar clientes**: pausar la automatización 1 antes de correr el importador.

## Números

- **Número oficial**: el que Serenella usa hoy en WhatsApp Business con sus clientes. No se toca hasta que todo esté probado; recién ahí se conecta por coexistencia.
- **Número de prueba**: un chip nuevo, solo para probar. Se registra directo en la API, sin la app WhatsApp Business ni coexistencia. Ese número queda solo en la API: no se puede usar desde ninguna app de WhatsApp.
- Al pasar al número oficial, cambian `WHATSAPP_PHONE_NUMBER_ID` y las plantillas: las plantillas son de cada cuenta de WhatsApp Business, así que si el número oficial queda en otra cuenta hay que aprobarlas de nuevo.

## Requisitos previos (los hace Facundo con ella)

1. Cuenta de Meta Business (business.facebook.com) a nombre de Serenella.
2. App de Meta (developers.facebook.com) con el producto WhatsApp y el número conectado por coexistencia desde la app WhatsApp Business.
3. Verificación del negocio, si Meta la pide para superar el límite inicial de envíos.
4. Plantillas aprobadas por Meta: `ficha_admision`, `encuesta_sesion`, `acuse_consulta`, `info_curso` y `alerta_opinion` (textos arriba).
5. Método de pago en la cuenta de WhatsApp de Meta.
6. Webhook en la app de Meta: URL `https://serenellacoaching.com/api/whatsapp/webhook`, token de verificación = `WHATSAPP_VERIFY_TOKEN`, suscripción al campo `messages`.
7. Variables en Hostinger: las `WHATSAPP_*`, `CRON_SECRET` y `SUPABASE_SERVICE_ROLE_KEY`. Después, un build nuevo.
8. En Supabase: `select vault.create_secret('<CRON_SECRET>', 'whatsapp_cron_secret');`
9. Activar cada automatización en Mi sitio → Mensajes automáticos.

## Fuera de alcance

Chatbot o respuestas generadas por IA, agenda o turnos, campañas masivas.

## Criterios de aceptación

- Un webhook con firma inválida se rechaza (test).
- Registrar una sesión agenda la encuesta, que sale una sola vez aunque el cron corra dos veces.
- Un cliente con `whatsapp_opt_out` no recibe mensajes automáticos.
- Un mensaje entrante de un cliente aparece en su ficha.
