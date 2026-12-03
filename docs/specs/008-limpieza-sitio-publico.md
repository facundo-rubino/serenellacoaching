# 008 – Limpieza del sitio público (arquitectura, seguridad, tooling)

## Objetivo

Llevar el sitio público (y las reglas de código del repo) a los estándares de `barber-app` y `resto-app`, adaptados a lo que es Serenella: **un Next.js con SSR + Supabase que mantiene un solo programador**. Código seguro, predecible y fácil de extender sin cambiar lo que ve la visitante ni lo que usa Serenella.

No es un rediseño: el sitio se tiene que ver igual al terminar (salvo detalles de accesibilidad).

## Qué tomamos de las referencias y qué no

| De las referencias                                                                                | Acá                                                                                                              |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `features/<f>/{api,model,ui,index.ts}`, routes solo componen, `index.ts` como única puerta        | **Sí**, adaptado: `data/` (server-only, Supabase) en lugar de `api/`; `actions.ts` para server actions.          |
| Archivos kebab-case, un componente por archivo, named exports                                     | **Sí**.                                                                                                          |
| Lint de capas (import boundaries), `max-lines`, `--max-warnings 0`, sin `dangerouslySetInnerHTML` | **Sí**, con `eslint-plugin-boundaries` o `no-restricted-imports` (lo que salga más simple).                      |
| Sin `useMemo`/`useCallback` (React Compiler)                                                      | Solo si activamos React Compiler (fase 1 lo evalúa; si complica el build en Hostinger, no).                      |
| Formularios con `onSubmit` + TanStack mutation (RESTO-038)                                        | **No**: en Next lo idiomático es `<form action>` + `useActionState`. Se mantiene.                                |
| Tailwind + tokens                                                                                 | **No Tailwind**. SCSS modules + tokens semánticos (`brand`, `muted`, `surface`…) sin hex sueltos en componentes. |
| Cliente OpenAPI generado                                                                          | **No aplica** (Supabase). En su lugar: tipos de filas + parseo con `zod` en el borde de datos.                   |
| Errores mapeados por código, nunca por texto                                                      | **Sí**: las actions devuelven `{ code }` y la UI tiene el catálogo de mensajes.                                  |
| Vitest + Testing Library, Playwright + axe, `verify` en CI                                        | **Sí**.                                                                                                          |
| i18n con `t()`                                                                                    | **No** (sitio solo en castellano). Los textos quedan en `model/copy.ts` por feature, no regados en JSX.          |

## Estructura objetivo

```
src/
  app/
    layout.tsx                  html/body, fuentes, nonce. Sin AppShell.
    (public)/
      layout.tsx                header, footer, skip-link, back-to-top
      page.tsx                  home: solo compone features
      terapias/ cursos/ sobre-mi/ contacto/ testimonios/
      ficha/[token]/ encuesta/[token]/
      not-found.tsx, error.tsx
    admin/                      (se ordena en la fase 6)
    api/                        sin cambios funcionales
    sitemap.ts, robots.ts
  features/
    site/        data (settings, navegación, redes), ui (header, footer, back-to-top)
    content/     data (terapias, cursos, bloques, páginas), model (mapeo + fallback), ui (card, grid, listing, detail)
    home/        ui (hero, secciones de la home)
    faq/         ui
    contact/     ui (contact-section, map-embed)
    reviews/     ui (google-reviews-widget)
    inquiry/     actions, model (schema), ui (inquiry-form)
    intake/      actions, data (get_intake), model, ui
    survey/      actions, data (get_survey), model, ui
  shared/
    ui/          public-form, section-heading
    lib/         safe-url, rate-limit, env, cache-tags
    supabase/    public, server, admin, config
  styles/        _tokens.scss, _admin-tokens.scss, globals.scss
```

Reglas de capas (lint):

- `app/**` importa solo `features/*/index.ts` y `shared/**`.
- `features/A` no importa `features/B` salvo por su `index.ts`; `shared/` nunca importa `features/` ni `app/`.
- `data/**` y `actions.ts` llevan `import "server-only"`.
- `src/data/content.ts` **se elimina**: el fallback vive en `features/content/model/fallback.ts` (una sola fuente).

## Datos y caché

- Una función por consulta (`getSiteSettings`, `getNavigation`, `getTherapies`, `getContentItem(slug)`…) en vez de `getPublicContent()` que trae todo.
- Cada una envuelta en `unstable_cache` (o `"use cache"` si se activa `cacheComponents`) con **tags**: `site`, `navigation`, `contact`, `content`, `faq`, `pages`.
- Filas parseadas con `zod` (no `as Row`). Si la fila no valida → fallback + log sin datos personales.
- `content_blocks` se filtra por ítems publicados (hoy se piden todos).
- Admin: `revalidatePublicPaths()` se reemplaza por `revalidateTag(<tag>)` según lo que se guardó.
- Con CSP por nonce las **páginas** se renderizan en cada request, pero los **datos** salen de la caché: la visita no consulta Supabase salvo después de una edición.

## Seguridad

1. **URLs de la base validadas** (`shared/lib/safe-url.ts`):
   - Links internos: solo rutas relativas que empiezan con `/` (no `//`).
   - Externos (redes, reseñas): solo `https:`; `mailto:`/`tel:` construidos por nosotros.
   - Mapa: solo `https://www.google.com/maps/embed?…` (y `maps.google.com`). Si no valida, no se muestra el iframe.
   - Imágenes: rutas locales o el host de Supabase Storage del proyecto.
   - Validación al **guardar** (zod en las actions del admin) **y** al **leer** (defensa en profundidad).
2. **Rate limit** en consulta, ficha y encuesta: tabla `form_rate_limits` + función `security definer` que cuenta envíos por hash de IP (SHA-256 + salt; nunca IP en claro) en una ventana de tiempo. Límite inicial: 5 por 10 min por formulario. El honeypot queda.
3. **CSP con nonce** generado en `src/proxy.ts` (Next 16): `script-src 'self' 'nonce-…' 'strict-dynamic'` sin `'unsafe-inline'`. GA y EmbedSocial cargados con el nonce. `style-src` sigue con `'unsafe-inline'` (lo exige `next/font` y estilos inline de terceros).
4. **Headers**: HSTS (`max-age=63072000; includeSubDomains`), `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `Permissions-Policy` ampliada (`payment=(), usb=(), interest-cohort=()`…).
5. **Env**: `shared/lib/env.ts` valida con zod las variables públicas y del servidor al arrancar; sacar las de PayPal que no se usan de `.env.example` o marcarlas como futuras.
6. **Logs**: ningún `console.*` con datos de formularios; un helper `logError(scope, error)` que solo registra código y mensaje técnico.

## Rendimiento y accesibilidad

- Fuentes: de 3 familias a las que realmente usan los tokens (auditar; objetivo ≤ 2, con solo los pesos usados).
- `Image` con `sizes` correctos; `priority` solo en el hero.
- `AppShell` (cliente) desaparece: header/footer quedan como server components y solo el menú móvil y el botón "volver arriba" son cliente.
- WCAG 2.2 AA verificado con axe en e2e. Foco visible, uso completo con teclado y sin scroll horizontal a 320 px.

## Tooling y gates

- Prettier (se mantiene el `.prettierrc.json` actual: comillas dobles, `printWidth` 100) + `format:check`.
- ESLint: `--max-warnings 0`, reglas de capas, `max-lines` 200 en `features/*/ui`, named exports (excepto archivos de rutas de Next), sin `dangerouslySetInnerHTML`, sin `eslint-disable` nuevos sin comentario.
- Vitest + Testing Library + jsdom: migrar los `*.test.mjs` actuales y sumar tests de `model/` (mapeo, fallback, safe-url, schemas) y de los formularios (éxito, error que conserva lo escrito, honeypot).
- Playwright + `@axe-core/playwright`: home, terapia, curso, contacto (envío), ficha y encuesta con token falso → 404. Contra `next start` con Supabase sin configurar (usa el fallback) y las actions mockeadas.
- Script `verify`: `format:check → lint → typecheck → test → build`. `check` (lo que pide CLAUDE.md antes de pushear) pasa a ser `verify`.
- `.github/workflows/ci.yml`: `verify` + e2e en cada PR.
- Dependencias con versión exacta (sin `^`) para las nuevas.

## Fases

Cada fase deja el repo verde (`verify`) y queda sin commitear para que la revises.

1. **Tooling** (hecha): Prettier, ESLint estricto (sin reglas de capas todavía), Vitest (migrar tests), script `verify`, CI.
2. **Estructura** (hecha): route group `(public)`, `features/` + `shared/`, kebab-case, borrar `data/content.ts` y `AppShell`, reglas de capas activadas.
3. **Datos y caché** (hecha): consultas por feature, zod en las filas, tags + `revalidateTag` en el admin.
4. **Seguridad** (hecha): safe-url (lectura y escritura), rate limit (migración), proxy con nonce, headers, env.
5. **Tests y a11y** (hecha): unit/componentes de lo nuevo, Playwright + axe, fuentes e imágenes.
6. **Admin**: pasa a la [spec 009](009-estilo-y-estructura-admin.md), junto con el estilo nuevo del admin.

## Fuera de alcance

- Rediseño visual o textos nuevos.
- Cambiar el stack (Tailwind, SPA, cliente generado).
- Tablas nuevas además de `form_rate_limits`; tocar RLS existente.
- WhatsApp, cursos online, PayPal.
- Harness/OpenSpec de resto-app (demasiado para un repo de una persona).

## Criterios de aceptación

- [x] `npm run verify` pasa local y en CI; e2e + axe pasan sin violaciones serias ni críticas.
- [x] Ningún archivo de `src/app/(public)` importa Supabase ni `shared/supabase` directamente.
- [x] `src/data/` y `AppShell` no existen; no hay contenido duplicado.
- [x] Una visita a la home después de calentar la caché no hace consultas a Supabase; editar una terapia en el admin la actualiza en el sitio al recargar.
- [x] Un `cta_href = "javascript:…"` o un mapa con host ajeno guardado en la base no se renderiza (test).
- [x] El sexto envío del formulario de contacto desde la misma IP en 10 min devuelve el mensaje de "esperá un momento" (test).
- [x] La respuesta HTML no tiene `'unsafe-inline'` en `script-src` y trae HSTS; GA y las reseñas siguen funcionando.
- [ ] El sitio se ve igual que antes (comparación de capturas mobile y desktop de home, terapia, contacto).
- [ ] Ningún log incluye nombre, email, teléfono ni mensaje de un formulario.

## Preguntas abiertas

- ¿El hosting de Hostinger pasa la IP real en `x-forwarded-for`? (lo necesita el rate limit; si no, se limita por token/sesión).
- ~~¿React Compiler sí o no?~~ No, por ahora (ver notas de la fase 5).
- ¿Se puede borrar la tabla `reviews`? (sigue sin usarse; pendiente de la spec 000).

## Notas de implementación

- **Fase 1**: `.gitattributes` fija LF (el repo ya guardaba LF; `core.autocrlf=true` en Windows hacía que Prettier marcara todo). Prettier quedó con comillas dobles. React Compiler queda para la fase 5.
- **Fase 2**:
  - Las capas se controlan con `no-restricted-imports` (sin plugin extra) y los nombres con `scripts/check-filenames.mjs`, dentro de `npm run lint`.
  - Arreglado de paso: la ficha ofrecía "Hotmart" y "Anuncio" en "¿Cómo me conociste?" pero el servidor los rechazaba. Ahora la ficha muestra solo lo que acepta (`intakeReferralSources`), con test.
  - `getSiteUrl` pasó a `shared/lib/site-url.ts` (no es de Supabase).
  - Las URLs desconocidas de `/admin` van a `admin/not-found.tsx` (catch-all `admin/[...missing]`) y no muestran el header público, como hacía `AppShell`.
  - Comparación del HTML prerenderizado antes y después: igual en home, terapias, cursos, sobre mí, detalle de terapia y curso. En contacto solo cambia el id interno de la server action y en el 404 un marcador vacío de Suspense.
- **Fase 3**:
  - `getPublicContent()` (10 consultas por render, todo junto) se reemplazó por consultas chicas en `features/content/data/queries.ts`: `getSiteInfo`, `getNavigation`, `getContactInfo`, `getContentList(type)`, `getContentItem`, `getFaqItems`, `getPage(key)`, `getAbout`. Columnas explícitas (no `select *`), filas validadas con zod (`model/rows.ts`) y mapeo puro con tests (`model/map.ts`).
  - Caché: `unstable_cache` (`shared/lib/cache.ts`) con tags `site`, `navigation`, `contact`, `content`, `faq`, `pages`, y como red de seguridad un vencimiento de 24 h para lo que se edite directo en Supabase. Si una consulta falla, el error no se guarda en caché: se loguea (sin datos personales, `shared/lib/log.ts`) y se muestra el texto incluido en el código **solo para esa parte**.
  - Admin: `revalidatePublicPaths()` pasó a `expirePublicContent(tag)` con `updateTag`, solo del tag de lo que se guardó (las fotos expiran todo).
  - Los bloques de contenido se traen anidados en su ítem publicado (antes se bajaban todos). Se dejó de leer la tabla `reviews` (no se muestra) y `form_url`.
  - Probado con un Supabase falso local: los tags llegan a la caché de cada página (`x-next-cache-tags`) y 10 visitas seguidas, incluidas rutas dinámicas, no hacen ninguna consulta.
- **Fase 4**:
  - `shared/lib/safe-url.ts`: reglas para links (página del sitio o https), redes (solo https), mapa (solo embeds de Google Maps) e imágenes (archivos locales o Supabase Storage, lo mismo que permite `next.config`; otra cosa hacía fallar a `next/image`). Se aplican al guardar en el admin (con mensajes simples) y al leer (`model/map.ts`): un link inseguro no se muestra, una foto insegura se reemplaza y un mapa inválido se oculta. Antes el admin aceptaba `//otro-sitio.com` como "ruta interna", `http:` y fotos/botones sin validar.
  - El admin mostraba el JSON crudo de zod cuando algo no validaba; ahora muestra el primer mensaje.
  - Límite de envíos: migración `202612030001_form_rate_limits.sql` + `shared/lib/rate-limit.ts`. 5 por formulario cada 10 min por visitante, identificado por HMAC de la IP con `RATE_LIMIT_SECRET` (la IP no se guarda). Si falta el secreto, la IP o la migración, el formulario sigue andando (falla abierto) y queda un log. Como `submit_inquiry` se puede llamar directo con la clave pública, un trigger además limita a 30 consultas por hora en total.
  - CSP con nonce en `src/proxy.ts` (`shared/lib/csp.ts`): scripts solo con nonce + `'strict-dynamic'`, sin `'unsafe-inline'`. Las páginas pasan a renderizarse en cada visita (ƒ); los datos siguen en caché. Headers nuevos: HSTS, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, Permissions-Policy ampliada y CSP propia para `/api`.
  - `env.ts` no se hizo: `scripts/validate-env.mjs` ya valida antes de cada release y duplicarlo iba a desincronizarse. Se le sumó `RATE_LIMIT_SECRET`.
  - Verificado con el servidor real: los 28 `<script>` de la home llevan el nonce, el nonce cambia en cada request, GA se renderiza.
- Para el deploy de la fase 4: aplicar la migración en Supabase y cargar `RATE_LIMIT_SECRET` en Hostinger antes de publicar.
- Pendiente para la fase 5: e2e en navegador que falle ante cualquier violación de CSP (GA y reseñas de EmbedSocial cargan scripts por `'strict-dynamic'`); y los formularios públicos pierden lo escrito cuando hay un error (React reinicia el form después de la action).
- Pendiente para la fase 5: los 404 de rutas dinámicas (`/ficha/<token inválido>`, `/terapias/<no existe>`) devuelven el `<body>` vacío y el contenido llega solo por el payload de React (ya pasaba antes de la limpieza). Sin JavaScript no se ve nada.
- **Fase 5**:
  - e2e con Playwright (`npm run e2e`, también en la CI): build de producción contra `e2e/fake-supabase.mjs`, un PostgREST de mentira con datos de prueba, así nunca toca datos reales. Desktop y mobile (Pixel 7). Cada test falla ante una violación de CSP o un error de página; GA queda bloqueado. Cubren: todas las páginas con axe (WCAG 2.2 AA, falla en serias y críticas), links inseguros de la base que no se muestran, sin scroll horizontal a 320 px, 404 de rutas y de links de ficha/encuesta inválidos, nonce por request + headers, y los formularios (contacto, curso, ficha, encuesta, y el sexto envío frenado por el límite).
  - Formularios: `PublicForm` envía con `onSubmit` + `startTransition`, así React ya no vacía el form cuando hay un error (sin JavaScript sigue andando con `action`).
  - Contraste (axe marcaba 18 fallas): `$color-muted` #777 → #6e6e6e; nuevo `$color-accent-text` #bf4327 para texto coral (el coral #ff7453 queda en fondos y decoración; la barra de arriba del header lo usaba de fondo, pero resultó demasiado oscura y volvió al coral con texto oscuro, como los botones); los grises #aaa fijos pasan al token; y los botones coral llevan texto oscuro (`$color-on-accent`, 5.96:1) en vez de blanco (2.66:1). Es el único cambio visible de la limpieza: si se prefiere texto blanco, la alternativa es un coral más oscuro de fondo en los botones (cambiar un token).
  - Imágenes: todas tienen `sizes`; `priority` solo en la foto principal de cada página (hero, sobre mí, detalle) y en las dos primeras tarjetas de los listados.
  - Fuentes: las tres familias se usan (Open Sans en el texto, Roboto en títulos y botones, Poppins en el menú y el admin). Bajarlas a dos cambia el aspecto, queda fuera de esta spec. Se sacó el peso 300 que nadie usaba.
  - React Compiler: no. El sitio casi no tiene código de cliente (menú, volver arriba, formularios) y suma un plugin de Babel al build que en Hostinger ya corre con SWC en WASM. Revisar si el admin crece en interactividad.
  - Los 404 de páginas dinámicas (terapia o curso inexistente, link de ficha/encuesta inválido) siguen llegando con el `<body>` vacío: es cómo Next 16 resuelve un `notFound()` en una página que se renderiza en cada visita (y con el nonce todas lo hacen). El código 404 es correcto y con JavaScript se ve la página de "no encontrada" con el header (cubierto por e2e). Sin JavaScript no se ve nada; no vale la pena pelearlo.
  - `scripts/e2e.mjs` corre los CLIs con node directo, sin shell.
