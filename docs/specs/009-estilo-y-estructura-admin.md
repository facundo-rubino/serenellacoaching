# 009 – Nuevo estilo y estructura del admin

Prototipo visual aprobado (datos de ejemplo): https://claude.ai/artifact/NHbvhTzwRSzwDtik7kvFYu

Origen: spec `008-estilo-dashboard.md` de la rama `claude/beautiful-shannon-0sl2vh`, renumerada (la 008 es la limpieza del sitio público) y unida a la fase 6 de esa limpieza: cada pantalla del admin se reestructura y toma el estilo nuevo en el mismo paso, así nada se toca dos veces.

## Objetivo

Renovar la cara del admin para que Serenella lo sienta cálido y simple, y lo use sobre todo desde el celular, y ordenar su código con las mismas reglas que el sitio público (spec 008). Esta spec cubre el **estilo base**, la **navegación**, la **pantalla de inicio** y el **pase de estilo y estructura** del resto de las pantallas que ya existen, sin cambiar lo que hacen. Pantallas nuevas (agenda con turnos futuros, notas) llevan su propia spec.

Dirección elegida: crema cálido + tarjetas redondeadas + naranja de marca como acento + barra inferior flotante, con tipografía sans-serif. Referencias de Mobbin: Atoms y 5 Minute Journal (fondo y tarjetas), Headspace, Rover y ClassPass (agenda y listas), Shopify y Rover (clientes y notas).

## Modelo de datos

Sin cambios de base de datos. El inicio lee datos que ya existen (clientes, sesiones). Si todavía no hay sesiones, se muestra el estado vacío (ver UX).

## Estilo

### Modo claro y modo oscuro (obligatorios)

El admin tiene **los dos modos**. El modo claro es el de referencia y el que se ve por defecto si el dispositivo no indica otra cosa.

- Cada color es una variable. Los dos modos redefinen las mismas variables; ningún componente usa un color fijo.
- Sigue la preferencia del dispositivo (`prefers-color-scheme`). Hay un selector manual "Claro / Oscuro / Automático" en la pantalla "Más". La elección se recuerda en el navegador.
- Todas las pantallas se revisan en los dos modos antes de dar la tarea por terminada.
- Contraste mínimo AA en ambos. El naranja sirve para botones, íconos y pestaña activa. El texto va en tono oscuro (claro) o claro (oscuro), nunca naranja sobre crema en tamaño chico.

| Variable                                   | Claro                                        | Oscuro                                       |
| ------------------------------------------ | -------------------------------------------- | -------------------------------------------- |
| Fondo                                      | `#f8f4ee`                                    | `#1c1a17`                                    |
| Tarjeta                                    | `#ffffff`                                    | `#26231f`                                    |
| Suave (íconos, fondos secundarios)         | `#f1ebe2`                                    | `#2f2b26`                                    |
| Texto                                      | `#222222`                                    | `#f4efe8`                                    |
| Texto secundario                           | `#555049`                                    | `#cfc8bd`                                    |
| Texto apagado                              | `#6f6a62` (\*)                               | `#9a9388`                                    |
| Línea                                      | `#e8e0d4`                                    | `#3a352f`                                    |
| Acento (naranja de marca, `$color-accent`) | `#ff7453`                                    | `#ff7453`                                    |
| Acento suave                               | `#ffe9e2`                                    | `#3b2a24`                                    |
| Texto sobre acento                         | `#1c1a17` (\*)                               | `#1c1a17`                                    |
| Éxito / aviso (fondo y texto)              | `#effaf4` / `#27734b`, `#fff5e7` / `#956119` | `#1f2e26` / `#7bd6a4`, `#322a1b` / `#f0c27a` |

Los valores salen del prototipo. Los colores de peligro ya existentes en `src/styles/_admin-tokens.scss` también necesitan versión oscura.

(\*) Ajustados respecto del prototipo para cumplir AA, que esta misma spec exige:

- Texto apagado claro: `#8a847b` daba 3.46:1 sobre el fondo crema. `#6f6a62` da 4.90:1 sobre el fondo y 4.53:1 sobre el suave.
- Texto sobre acento claro: blanco sobre `#ff7453` da 2.66:1. El tono oscuro da 6.1:1, igual que en modo oscuro y que los botones del sitio público (spec 008, fase 5).

### Resto del estilo

- Tipografía: DM Sans (400, 500, 700), sin serif, cargada con `next/font` solo en el admin. Títulos 26 px, secciones 18 px, texto 16 px, notas chicas 12–14 px.
- Tarjetas con bordes muy redondeados (≈ 22 px) y sin sombra fuerte. Botones principales de alto mínimo 56 px.
- Los tokens van en `src/styles/_admin-tokens.scss`. No se toca el sitio público.
- El prototipo no está en el repo: se construye desde esta spec y Facundo compara el inicio contra el prototipo antes de seguir con las demás pantallas.

## UX

Una tarea por pantalla, castellano simple, mobile first, sin jerga técnica.

### Navegación

Barra inferior flotante, con forma de píldora, de cuatro accesos: **Inicio, Clientes, Agenda, Más**. La pestaña activa se resalta con el acento suave. Respeta el área segura del celular. En pantallas anchas (escritorio) se mantiene centrada, con ancho máximo de 420 px para el contenido del inicio.

"Más" reúne Consultas, Mi sitio, Avanzado (solo dueña), el selector de tema y cerrar sesión.

### Inicio

De arriba hacia abajo:

1. Saludo "Buen día, Serenella" (según la hora: buen día, buenas tardes, buenas noches) y la fecha.
2. Dos botones grandes: **Nueva sesión** (acento) y **Nuevo cliente**.
3. **Sesiones de hoy**: hora grande, duración, nombre del cliente y tipo de sesión. La sesión en curso lleva borde naranja y la etiqueta "Ahora". Cada tarjeta abre la ficha del cliente. Enlace "Ver semana".
4. **Para hacer**: notas sin escribir de sesiones pasadas, y clientes sin próximo turno (aviso a las 3 semanas, ajustable más adelante).
5. Debajo, las métricas que ya existen (las que hoy muestra el inicio).

Estados:

- **Sin sesiones hoy**: tarjeta "Hoy no tenés sesiones" con el botón "Nueva sesión".
- **Sin pendientes**: se oculta la sección "Para hacer".
- **Cargando**: tarjetas con fondo suave, sin saltos de diseño.

Textos: sin las palabras slug, SEO, status ni similares. Los estados se muestran como etiquetas ("Ahora", "Pendiente").

## Estructura (fase 6 de la spec 008)

Las mismas reglas que el sitio público: kebab-case, named exports, capas, `max-lines` 200 en `ui/`.

```
src/app/admin/                 rutas finas: leen datos y llaman a la feature
src/features/admin-shell/      layout, navegación (barra inferior + menú lateral), tema, toaster,
                               piezas de formulario comunes (campos, action-form)
src/features/admin-auth/       login, MFA, guardas (requireAdmin)
src/features/admin-home/       inicio: saludo, accesos, sesiones de hoy, para hacer, métricas
src/features/admin-clients/    listado, ficha, alta, importar, recontactar, registrar sesión
src/features/admin-agenda/     sesiones (pantalla "Agenda")
src/features/admin-inquiries/  consultas
src/features/admin-site/       "Mi sitio" (contenido público)
src/features/admin-advanced/   avanzado (solo dueña)
```

Cada feature con `data/` (consultas), `model/` (tipos y zod), `ui/` y `actions.ts`. `src/lib/admin` se repartió entre las features: `actions.ts` (843 líneas) se parte por tarea. Los estilos salen de `admin.module.scss` (1091 líneas) a un módulo por componente; los tokens comunes quedan en `_admin-tokens.scss`. Los datos de clientes nunca pasan por `src/shared` ni por rutas públicas.

## Fuera de alcance

- Funciones nuevas en clientes, agenda y notas (cada una con su spec). Acá solo cambian estilo y estructura, más "Sesiones de hoy" y "Para hacer" en el inicio.
- Conexión con Google Calendar. Va en una spec aparte, en tres pasos: solo lectura, del backoffice a Google, ambos sentidos. Mientras tanto el inicio lee las sesiones propias de la app.
- Cambios en el sitio público.
- Métricas o gráficos nuevos.

## Criterios de aceptación

- [x] El admin tiene modo claro y modo oscuro. Todas las variables de color están definidas para los dos y ningún componente usa un color fijo.
- [x] El modo claro es el que se ve por defecto si el dispositivo no indica otra preferencia.
- [x] En "Más" se puede elegir Claro, Oscuro o Automático, y la elección se recuerda sin parpadeo al cargar.
- [ ] El inicio coincide con el prototipo en los dos modos, en un ancho de 390 px, sin scroll horizontal.
- [x] La barra inferior tiene cuatro accesos y no tapa el contenido ni el botón de la pestaña activa.
- [x] Los estados vacío y de carga están resueltos.
- [x] Texto con contraste AA en ambos modos (axe en e2e).
- [x] Ninguna ruta pública ni log muestra datos de clientes. El admin solo carga con sesión de admin (RLS solo-admin).
- [x] Todas las pantallas del admin usan el estilo nuevo y la estructura de arriba, sin cambios de comportamiento.
- [x] El script del tema lleva el nonce de la CSP (spec 008) y no hay violaciones de CSP en el admin.
- [x] `npm run verify` pasa.

## Plan de implementación

Cada paso deja `npm run verify` verde y queda sin commitear para revisar.

1. **Base de estilo** (hecho). Variables CSS claro/oscuro de la tabla bajo un atributo del admin (no afectan el sitio público): claro por defecto, oscuro por `prefers-color-scheme` y `[data-theme]`. Los `$color-*` del admin pasan a apuntar a `var(--…)`; los 19 `rgba()` a variables; peligro con versión oscura. DM Sans solo en el admin. Radios y alturas nuevas.
2. **Tema** (hecho). Claro / Oscuro / Automático, guardado en `localStorage`, aplicado con un script mínimo en el layout del admin (con nonce) para evitar el parpadeo.
3. **Navegación (`admin-shell`)** (hecho). Celular: barra inferior flotante tipo píldora con Inicio, Clientes, Agenda, Más. Escritorio: menú lateral con los colores nuevos. "Sesiones" pasa a "Agenda".
4. **Inicio (`admin-home`)** (hecho, falta el punto de control). Estilo nuevo + "Sesiones de hoy" y "Para hacer" arriba; las métricas actuales quedan debajo. **Punto de control**: Facundo lo compara con el prototipo en claro y oscuro.
5. **Pantalla por pantalla** (hecho): clientes → agenda → consultas → mi sitio → avanzado → login/MFA. Cada una se mueve a su feature, se parte en componentes de menos de 200 líneas y toma el estilo nuevo.
6. **Cierre** (hecho). Borrar `admin.module.scss` y `src/lib/admin`, extender las reglas de capas y kebab-case a `src/app/admin` y `src/features/admin-*`, e2e del admin (login con usuario de prueba contra el Supabase falso, inicio y navegación, axe en claro y oscuro).

Decidido:

- "Sesiones" pasa a llamarse **"Agenda"** en el menú y en los títulos. La ruta `/admin/sesiones` no cambia por ahora.
- El estilo nuevo es solo del admin; el sitio público queda como lo dejó la spec 008.
- Estructura y estilo se hacen juntos, pantalla por pantalla.

Decisiones abiertas:

- "Registrar sesión" queda en lugar de "Nueva sesión" del prototipo hasta que exista la agenda con turnos futuros (propuesta aplicada; confirmar en el punto de control).

## Notas de implementación

- **Pasos 1 a 3**:
  - `_admin-tokens.scss`: los `$color-*` del admin son `var(--admin-…)`; los valores de cada modo están en los mixins `admin-theme-light` y `admin-theme-dark`. El admin ya no usa los tokens del sitio público. Sin `rgba()` sueltos: foco, overlay y sombras también son variables.
  - `features/admin-shell`: `AdminThemeRoot` (colores, DM Sans y el script del tema con el nonce, en `app/admin/layout.tsx`, así login y MFA también cambian de modo), `AdminShell` (menú lateral en escritorio con todas las secciones; barra flotante de 4 pestañas en celular, sin menú hamburguesa) y la pantalla `/admin/mas` (secciones, apariencia, ver el sitio, cerrar sesión). `AdminDashboardShell` se borró.
  - El modo oscuro aplica con `prefers-color-scheme` salvo que se elija Claro; `[data-theme]` lo fuerza. La elección vive en `localStorage` (`admin-theme`).
  - Del `admin.module.scss` salieron los estilos del menú viejo (1091 → ~720 líneas). Tarjetas con radio 22 px, sombras suaves y botones principales de 56 px. El resto de las pantallas todavía usa ese archivo hasta su paso.
  - e2e del admin (`e2e/admin.spec.ts`): el Supabase falso ahora simula una administradora con Google y segundo factor (`e2e/admin-session.ts` arma la cookie). Recorre inicio, clientes, agenda, más, consultas, mi sitio y avanzado en claro y oscuro con axe, guarda capturas en `test-results/`, y prueba la barra de 4 pestañas y que el tema elegido se recuerde.
- **Paso 4 (inicio)**:
  - `features/admin-home`: saludo según la hora y fecha (siempre en hora de Uruguay, `shared/lib/dates.ts`; el servidor corre en UTC), "Registrar sesión" y "Nuevo cliente", **Sesiones de hoy**, **Para hacer** y debajo "Tu mes" con lo que ya mostraba el inicio. Columna de 420 px centrada también en escritorio.
  - **Diferencia con el prototipo**: las sesiones guardan fecha pero no hora ni duración, así que "Sesiones de hoy" muestra las sesiones registradas hoy (cliente, terapia, modalidad) sin hora y sin la etiqueta "Ahora". Para tener eso hace falta guardar hora y duración: va en la spec de la agenda con turnos futuros (esta spec no cambia la base).
  - "Para hacer" (`model/todo.ts`, con tests): consultas sin responder, sesiones de los últimos 30 días sin notas y clientes que no vienen hace entre 3 semanas y 60 días (los más cercanos a 3 semanas primero, que es cuando todavía es natural escribir). Pasados los 60 días siguen en "Hace tiempo que no vienen". Se oculta si no hay nada.
  - Cargando: `(panel)/loading.tsx` con tarjetas de fondo suave, para todas las pantallas del panel.
  - Los datos siguen en `src/lib/admin/dashboard.ts` (ahora devuelve todo listo para mostrar, con los links de WhatsApp) hasta que el paso de clientes los mueva a su feature.
  - El e2e del admin suma datos de ejemplo en el Supabase falso y un test del inicio.
- **Paso 5 – Clientes**:
  - `features/admin-clients`: `model` (tipos, teléfono/WhatsApp, país y días sin venir, resumen de sesiones, mensajes, importación, con sus tests), `data/clients.ts` (`server-only`), `actions.ts` e `import-action.ts` (server actions con zod y `requireAdmin` de `features/admin-auth`) y `ui` partida en componentes de menos de 200 líneas. Las rutas de `app/admin/(panel)/clientes/*` quedan finitas. `src/lib/admin/{clients,messages,session-summary}.ts` son reexportaciones temporales hasta el cierre.
  - Primitivas compartidas en `admin-shell/ui/admin-ui.module.scss` (página, tarjeta, formulario, botones, filas, etiquetas) para que las próximas pantallas no dependan de `admin.module.scss`.
  - Ficha del cliente: ahora arriba van **Sesiones** (resumen, "Registrar una sesión" plegado y el historial, que también muestra las notas de cada sesión), después la ficha de salud, los datos (los cuatro de uso diario a la vista y el resto en "Más datos"), compras, WhatsApp y archivar.
  - Arreglo: la fecha por defecto de una sesión nueva y la de "marcar compra como hecha" usan la fecha de Uruguay (antes, después de las 21 h se guardaba el día siguiente).
  - Pendiente fuera de esta spec: no hay forma de agregar notas a una sesión ya registrada, aunque "Para hacer" las pide. Va en una spec propia.
  - e2e: el Supabase falso respeta el filtro por `id` y devuelve historial por cliente; se suman ficha, nuevo, registrar sesión, recontactar e importar en claro y oscuro, y un test de la ficha (notas visibles y confirmación antes de eliminar una sesión).
- **Paso 5 – Agenda**:
  - `features/admin-agenda`: `data/sessions.ts` (las últimas 50 sesiones, igual que antes), `model/group-by-day.ts` (con tests) y `ui/agenda-page.tsx`. La ruta `/admin/sesiones` queda en una línea.
  - Las sesiones se agrupan por día con títulos "Hoy", "Ayer" o la fecha (con el año si es de otro año, siempre en hora de Uruguay). Cada fila muestra cliente, terapia y modalidad, marca "Sin pagar" y abre la ficha del cliente.
  - Sigue mostrando solo sesiones ya registradas: los turnos futuros con hora van en su propia spec.
  - e2e: datos de ejemplo de la agenda en el Supabase falso y un test de la agrupación y del "Sin pagar".
- **Paso 5 – Consultas**:
  - `features/admin-inquiries`: `data/inquiries.ts`, `actions.ts` (pasar a clientes y marcar como respondida, movidas sin cambios), `model/inquiry-info.ts` (con tests) y `ui/` (página y tarjeta). Salieron de `src/lib/admin` `listInquiries`, `InquiryRow` (queda reexportado) y las dos acciones.
  - Dos grupos: **Sin responder (n)** arriba y **Respondidas** abajo, con fondo suave. En las pendientes, "Responder por WhatsApp" es el botón principal; en las respondidas todos los botones son secundarios. Todos los botones de una tarjeta tienen la misma altura.
  - Arreglo: la fecha de cada consulta se muestra en hora de Uruguay (antes, una consulta de las 22 h figuraba con el día siguiente).
  - e2e: dos consultas de ejemplo (una pendiente de un curso, una respondida por WhatsApp ya ligada a un cliente) y un test de los grupos, del link de WhatsApp y de "Ver cliente".
- **Paso 5 – Mi sitio, Avanzado, login y MFA**:
  - `features/admin-site` ("Mi sitio") y `features/admin-advanced` ("Avanzado"): datos, acciones y una tarjeta plegable por tema (`FoldCard`), con cada terapia, curso, pregunta o enlace plegado adentro. Piezas comunes nuevas en `admin-shell`: `FoldCard`, `VisibilitySelect` y `DeleteButton`. `slugify` y `expirePublicContent` pasaron a `shared/lib`.
  - Sin jerga en las etiquetas, también en lo que solo ve Facundo: "Slug" → "Dirección de la página", "SEO título" → "Título en Google", "Eyebrow" → "Texto chico arriba del título", "CTA" → "Texto/Enlace del botón", "Alt" → "Qué se ve en la imagen", "Analytics ID" → "Código de Google Analytics".
  - `features/admin-auth`: acciones de login y MFA, la vuelta de Google (`handleOAuthCallback`; la ruta `auth/callback` queda en una línea) y las pantallas "Entrar a tu panel", "Código de seguridad" y "Protegé tu panel", en el estilo nuevo y en los dos modos. El error de `?error=` solo elige entre mensajes conocidos. El QR mantiene fondo blanco en modo oscuro para que se pueda escanear (único color fijo del admin, a propósito).
  - Cambios chicos de comportamiento: al eliminar una imagen, la ruta del archivo se lee de la base (antes venía del formulario); los errores de MFA ya no muestran el mensaje técnico de Supabase; el menú lateral de escritorio marcaba "Más" junto con Consultas, Mi sitio o Avanzado: ahora solo en su pantalla (en el celular "Más" sigue marcado en esas pantallas, a propósito).
- **Paso 6 – Cierre**:
  - Se borraron `src/lib/admin` (todo vive en las features), `admin.module.scss` y `AdminFields.tsx`. `src/lib/whatsapp/outbox.ts` usa `@/features/admin-clients`.
  - Lint: `src/app/admin/**` tiene las mismas reglas de capas que las rutas públicas (solo `@/features/<nombre>`, sin Supabase, sin `lib/` salvo `lib/whatsapp/cloud` para saber si WhatsApp está conectado, sin estilos propios).
  - e2e del admin: las 15 pantallas (inicio, clientes y sus 5 subpantallas, agenda, más, consultas, mi sitio, avanzado, entrar, código de seguridad y activar código) en claro y oscuro, en celular y escritorio, con axe; más los tests de barra de pestañas, tema, inicio, ficha, agenda y consultas.
  - Datos de clientes: el RLS solo-admin no cambió; además, una regla de lint impide que las rutas públicas importen `@/features/admin-*`.
  - Pendiente: el punto de control del inicio contra el prototipo (único criterio sin marcar).
