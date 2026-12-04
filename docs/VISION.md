# Visión del repo

## Objetivo

Darle a Serenella (terapeuta holística, poco contacto con la tecnología) **un backoffice simple** para llevar su consultorio, y un sitio público que la presente.

Orden de prioridad:

1. **Base del negocio**: clientes, sesiones, terapias. Saber quién viene, de dónde, hace cuánto y qué elige.
2. **Sitio público** estable y editable sin configuración técnica (textos, terapias, FAQ, contacto).
3. **CRM liviano**: consultas del sitio, ficha de admisión, satisfacción y WhatsApp con mensajes armados (spec 005).
4. Recién después: **cursos online**. Los posteos en redes quedan fuera: se descartó el gestor automático (ver spec 005).

## Principios de producto

- **Una tarea por pantalla.** Nada de paneles con 10 secciones desplegables.
- **Lenguaje de ella**, no de developer: "Clientes", "Sesiones", "Mi sitio". Nunca "slug", "SEO", "status", "sort order", "metadata".
- **Mobile first**: lo va a usar desde el celular, al terminar una sesión.
- **Pocos campos obligatorios.** Cargar un cliente nuevo tiene que tomar < 1 minuto.
- **Lo técnico existe pero no se ve.** Configuración del sitio, navegación, SEO y redes quedan para el admin técnico (Facundo), fuera de la vista de ella.
- **Datos sensibles.** La info de clientes es de salud/bienestar: solo accesible por admins, nunca pública, con consentimiento registrado.

## Principios técnicos

- Stack actual: Next.js (App Router) + TypeScript + SCSS + Supabase (Postgres, Auth, RLS, Storage) + Hostinger (app Node.js y correo). No sumar dependencias sin motivo.
- Toda tabla nueva: migración en `supabase/migrations`, RLS activado, políticas solo-admin salvo que sea contenido público.
- Server actions en `src/lib/admin`, validación con `zod`.
- Cada feature empieza con una spec en `docs/specs/` y se cierra con sus criterios de aceptación cumplidos.

## Roadmap

| Fase | Spec                                                                                    | Estado                                          |
| ---- | --------------------------------------------------------------------------------------- | ----------------------------------------------- |
| 0    | [000 – Limpieza y simplificación](specs/000-limpieza.md)                                | Hecha (faltan fotos y tests)                    |
| 1    | [001 – Clientes](specs/001-clientes.md)                                                 | Hecha                                           |
| 1    | [002 – Sesiones y terapias elegidas](specs/002-sesiones.md)                             | Hecha                                           |
| 2    | [003 – Admin simple (navegación y pantalla de inicio)](specs/003-admin-simple.md)       | Hecha                                           |
| 2    | [004 – Importar clientes existentes](specs/004-importar-clientes.md)                    | Hecha (falta planilla real)                     |
| 2    | [005 – Formularios propios, satisfacción y WhatsApp](specs/005-formularios-whatsapp.md) | Hecha (falta configurar el correo en Hostinger) |
| 2    | [008 – Limpieza del sitio público](specs/008-limpieza-sitio-publico.md)                 | Hecha (fases 1–5)                               |
| 2    | [009 – Nuevo estilo y estructura del admin](specs/009-estilo-y-estructura-admin.md)     | Hecha (falta el punto de control del inicio)    |
| 3    | API de WhatsApp Business (envíos automáticos)                                           | Pendiente de spec                               |
| 3    | Cursos online                                                                           | Pendiente de spec                               |

### Preguntas a responder antes de especificar la fase 3

**Cursos online**

- ¿Se venden o son gratis? ¿Con qué medio de pago (Mercado Pago, transferencia)?
- ¿Dónde se alojan los videos (YouTube no listado, Vimeo, plataforma tipo Hotmart)? Recomendación inicial: **no** construir una plataforma de cursos propia; usar una existente y enlazarla desde el sitio.
- ¿Los alumnos son los mismos clientes? (si sí, se vinculan a la tabla `clients`).
