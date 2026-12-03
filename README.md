# SerenellaCoaching

Sitio migrado a Next.js, React, TypeScript y SCSS nativo.

Objetivo y roadmap: ver [`docs/VISION.md`](docs/VISION.md). Cada feature se define primero como spec en [`docs/specs/`](docs/specs/).

## Scripts

- `npm run dev`: entorno local.
- `npm run build`: build de producción.
- `npm run start`: servir el build de producción.
- `npm run lint`: validación ESLint.
- `npm run typecheck`: validación TypeScript.
- `npm run check`: lint y TypeScript.
- `npm run env:check`: valida las variables obligatorias de producción.
- `npm run release:check`: validación completa previa a un release (entorno, lint, tipos y build).

## Arquitectura

- `src/app`: rutas App Router.
- `src/components`: componentes visuales reutilizables.
- `src/lib/content`: capa de lectura server-side para contenido público desde Supabase, con fallback local.
- `src/lib/admin`: guardas, acciones y data loader del dashboard `/admin`.
- `src/lib/routes.ts`: helpers de rutas.
- `src/styles`: tokens y estilos globales SCSS.
- `supabase/migrations`: esquema relacional, RLS, helpers y Storage.
- `supabase/seed.sql`: contenido inicial migrado desde el sitio hardcodeado.

Las imágenes públicas viven en `public/assets/img`.

## Supabase

1. Crear un proyecto Supabase y configurar en Hostinger/local:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL`
2. Aplicar migraciones y seed:
   - `supabase link`
   - `supabase db push`
   - Ejecutar `supabase/seed.sql` una vez desde SQL Editor o con `psql`.
3. Configurar Google OAuth:
   - Crear un cliente OAuth tipo **Web application** en Google Auth Platform.
   - Agregar `http://localhost:3000`, `https://serenellacoaching.com` y `https://www.serenellacoaching.com` como orígenes autorizados.
   - Agregar como redirect URI la callback que muestra Supabase en **Authentication → Providers → Google** (`https://<project-ref>.supabase.co/auth/v1/callback`).
   - Copiar el Client ID y Client Secret en el provider Google de Supabase y activarlo.
   - En **Authentication → URL Configuration**, configurar el Site URL y permitir `/admin/auth/callback` para local y producción.
4. Entrar una primera vez en `/admin/login` con la cuenta de Google elegida. El acceso será rechazado, pero Supabase creará el usuario y su perfil.
5. Marcar esa cuenta como admin:
   ```sql
   insert into public.profiles (id, email, role)
   select id, email, 'admin'
   from auth.users
   where email = 'admin@example.com'
   on conflict (id) do update set role = 'admin';
   ```
   Usar `'owner'` en lugar de `'admin'` para la cuenta técnica: ve además `/admin/avanzado` (configuración del sitio, navegación, redes, páginas y multimedia).
6. Volver a entrar con Google. El primer acceso autorizado obliga a configurar MFA TOTP antes de mostrar el dashboard.

El panel rechaza sesiones administrativas que no provengan de Google, aunque el usuario tenga rol `admin`.

## Reseñas de Google

La home muestra hasta 5 reseñas reales leídas del servidor con Places API (New), cacheadas 24 h. El botón del bloque y la ruta heredada `/testimonios` redirigen al perfil público de Google.

1. En Google Cloud, habilitar **Places API (New)** y crear una API key restringida a esa API.
2. Obtener el Place ID del negocio con el [Place ID Finder](https://developers.google.com/maps/documentation/places/web-service/place-id).
3. Configurar:
   - `GOOGLE_PLACES_API_KEY` y `GOOGLE_PLACE_ID` (solo servidor, sin `NEXT_PUBLIC_`).
   - `NEXT_PUBLIC_GOOGLE_REVIEWS_URL` con el enlace HTTPS al perfil público de Google.
4. Agregar las variables en local y en la app de Hostinger.

Places API devuelve como máximo 5 reseñas, elegidas por Google. Si faltan las variables o la API falla, el bloque no muestra reseñas y conserva el enlace a Google.

## Deploy en Hostinger

Hostinger aloja el sitio (app Node.js) y el correo. Los headers de seguridad están en `next.config.mjs` y `/api/health` sirve para las pruebas de humo.

Requisito: un plan con **Node.js Web App** (Business, Cloud o VPS). Los planes sin Node no pueden correr el admin ni los formularios.

1. En hPanel: **Websites → Add website → Node.js Web App**, conectar el repo de GitHub (rama `main`).
   - Node 22 o superior, build `npm ci && npm run build`, start `npm run start`.
2. Cargar las variables de `.env.example`: Supabase, sitio, reseñas y `SMTP_*` / `EMAIL_FROM` / `NOTIFY_EMAIL`.
3. Probar en la URL temporal de Hostinger: `/`, `/contacto`, `/admin/login`, `/api/health` (HTTP 200 y `checks.database: "ok"`), `/robots.txt` y `/sitemap.xml`.
4. DNS: en Namecheap, **Domain → Nameservers → Custom DNS** con `ns1.dns-parking.com` y `ns2.dns-parking.com`. Hostinger crea el registro A del sitio, los MX, SPF y DKIM.
5. Correo: en hPanel, **Emails**, crear `hola@serenellacoaching.com` y comprobar que SPF, DKIM y DMARC estén en verde.
6. Supabase Auth: el Site URL y los redirects de `/admin/auth/callback` tienen que usar el dominio final.
7. Comprobar SSL, el formulario de contacto (que llegue el mail), el login y el MFA.

La lista operativa completa para el lanzamiento y rollback está en [`RELEASE.md`](./RELEASE.md).
