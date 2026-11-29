# 005 – Formularios propios, satisfacción y WhatsApp

## Objetivo

Que el sitio y el admin funcionen como un CRM chico: las consultas entran solas, la gente nueva completa su ficha, cada sesión puede pedir una opinión, y todo se manda por WhatsApp con el mensaje ya escrito.

Reemplaza al gestor de publicaciones automático (Buffer/Gemini/Brevo/Canva), archivado en la rama local `archive/marketing-autopilot` y fuera de este repo.

## Decisiones (2026-11-29)

- **WhatsApp**: links `wa.me` con texto armado; ella toca "Enviar". La API oficial queda para una spec posterior, cuando el flujo esté probado.
- **Mail**: Resend por API (`fetch`, sin dependencias). Sale de `EMAIL_FROM` (dominio `serenellacoaching.com` verificado en Resend) con `reply-to` a la casilla de ella (`NOTIFY_EMAIL`). Sin `RESEND_API_KEY` no se envía nada y la app sigue funcionando.
- **Casillas del dominio**: todavía no existen. El dominio está en Namecheap y sus DNS en Vercel, sin MX. Mientras tanto, la casilla de respuesta es su Gmail.
- **Formularios públicos** escriben solo a través de funciones `security definer` (RPC). `anon` nunca lee ni inserta directo en tablas de clientes.
- **Teléfonos**: si no traen código de país, se asume Uruguay (`598`).

## Modelo de datos

Migración `202611290001_forms_crm.sql`:

- `inquiries`: consultas del sitio (`kind` contacto | curso, curso opcional, nombre, teléfono, email, mensaje, `client_id` cuando se pasa a clientes, `handled_at`). RLS solo-admin.
- `clients`: + `intake_token` (único), `intake_completed_at`. País por defecto `UY`.
- `client_sessions`: + `survey_token` (único), `survey_score` (1–5), `survey_comment`, `survey_answered_at`.
- RPC públicas: `submit_inquiry`, `get_intake`, `submit_intake`, `get_survey`, `submit_survey`. La ficha y la encuesta se responden **una sola vez** por token. `get_*` devuelve solo el primer nombre (y la terapia y fecha de la sesión, en el caso de la encuesta).

## UX

**Sitio**
- `/contacto`: formulario propio (nombre, WhatsApp, email, mensaje). Reemplaza al Google Form. "Comenzar" y "Recibí novedades" llevan ahí.
- Página de cada curso: "Quiero participar" → consulta con el curso asociado.
- `/ficha/[token]`: datos básicos + consentimiento obligatorio.
- `/encuesta/[token]`: 1 a 5 + comentario opcional.
- Las tres páginas están en `noindex`. Hay campo trampa contra bots.

**Admin**
- Menú: Inicio, Clientes, **Consultas**, Sesiones, Mi sitio (amplía el límite de 4 de spec 000/003: las consultas son trabajo diario).
- Consultas: pendientes primero; WhatsApp con respuesta armada, "Pasar a clientes" (crea el cliente con origen "Sitio web" y marca la consulta como atendida) y "Ya la respondí".
- Ficha del cliente: "Mandar ficha" (WhatsApp / mail) mientras no la completó. En cada sesión: "Pedir opinión" (WhatsApp / mail) o el puntaje recibido.
- Inicio: consultas sin responder, satisfacción promedio de los últimos 90 días y los últimos comentarios.
- "Hace tiempo que no vienen": WhatsApp con un saludo armado.

## Fuera de alcance

API de WhatsApp Business, envíos automáticos o programados, plantillas editables por ella, newsletter masivo, pagos.

## Configuración (la hace Facundo)

1. Resend: crear la cuenta, agregar el dominio `serenellacoaching.com` y copiar sus registros DNS (MX/TXT de `send.` y DKIM) en Vercel DNS.
2. Vercel: `RESEND_API_KEY`, `EMAIL_FROM="Serenella <hola@serenellacoaching.com>"`, `NOTIFY_EMAIL=<casilla de ella>`.
3. Casilla para recibir correo (opcional): reenvío gratis con ImprovMX (MX en Vercel DNS → Gmail de ella), o Zoho Mail Free si quiere una casilla real.

## Criterios de aceptación

- Con la anon key no se puede leer `inquiries`, `clients` ni `client_sessions`, y sí ejecutar las RPC.
- Una consulta del sitio aparece en Consultas y le llega un mail a ella (si Resend está configurado).
- Una ficha o encuesta ya respondida no se puede volver a enviar.
- `whatsappUrl("099 210 299")` → `https://wa.me/59899210299` (test).
- `npm run check`, `npm test` y `npm run build` pasan.
