# SerenellaCoaching

Sitio migrado a Next.js, React, TypeScript y SCSS nativo.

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
6. Volver a entrar con Google. El primer acceso autorizado obliga a configurar MFA TOTP antes de mostrar el dashboard.

El panel rechaza sesiones administrativas que no provengan de Google, aunque el usuario tenga rol `admin`.

## Reseñas de Google

La home muestra hasta 5 reseñas reales leídas del servidor con Places API (New), cacheadas 24 h. El botón del bloque y la ruta heredada `/testimonios` redirigen al perfil público de Google.

1. En Google Cloud, habilitar **Places API (New)** y crear una API key restringida a esa API.
2. Obtener el Place ID del negocio con el [Place ID Finder](https://developers.google.com/maps/documentation/places/web-service/place-id).
3. Configurar:
   - `GOOGLE_PLACES_API_KEY` y `GOOGLE_PLACE_ID` (solo servidor, sin `NEXT_PUBLIC_`).
   - `NEXT_PUBLIC_GOOGLE_REVIEWS_URL` con el enlace HTTPS al perfil público de Google.
4. Agregar las variables en local y en las variables de entorno de la app Node.js en Hostinger (hPanel).

Places API devuelve como máximo 5 reseñas, elegidas por Google. Si faltan las variables o la API falla, el bloque no muestra reseñas y conserva el enlace a Google.

## Deploy en Hostinger

Producción corre en Hostinger como aplicación Node.js (`npm run build` + `npm start`). Los headers de seguridad y la CSP viven en `next.config.ts`; `/api/health` sirve para smoke tests.

1. En hPanel, crear la aplicación Node.js apuntando al repositorio y cargar todas las variables obligatorias de `.env.example` en sus variables de entorno.
2. Ejecutar `npm run release:check` con las mismas variables que tendrá producción.
3. Deployar y validar:
   - `/`
   - `/admin/login`
   - `/api/health`
   - `/robots.txt`
   - `/sitemap.xml`
4. Confirmar que `/api/health` responde HTTP 200 y `checks.database: "ok"`.
5. Verificar SSL, navegación pública, formulario de contacto, login y MFA.

Las variables nuevas solo se leen al reiniciar la app: reiniciarla tras cambiarlas.

La lista operativa completa para el lanzamiento y rollback está en [`RELEASE.md`](./RELEASE.md).
