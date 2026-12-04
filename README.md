# SerenellaCoaching

Sitio migrado a Next.js, React, TypeScript y SCSS nativo.

Objetivo y roadmap: ver [`docs/VISION.md`](docs/VISION.md). Cada feature se define primero como spec en [`docs/specs/`](docs/specs/).

## Scripts

- `npm run dev`: entorno local.
- `npm run build`: build de producción.
- `npm run start`: servir el build de producción.
- `npm run lint`: ESLint sin warnings permitidos (`lint:fix` corrige lo automático).
- `npm run format`: formatea con Prettier (`format:check` solo verifica).
- `npm run typecheck`: validación TypeScript.
- `npm run test`: tests con Vitest (`test:watch` en modo interactivo).
- `npm run check`: formato, lint, TypeScript y tests (antes de pushear).
- `npm run verify`: `check` + build. Es lo que corre la CI en cada PR.
- `npm run env:check`: valida las variables obligatorias de producción.
- `npm run release:check`: validación completa previa a un release (entorno + `verify`).

## Arquitectura

- `src/app`: rutas App Router. Solo componen features; `(public)/` es el sitio (con header y footer), `admin/` el backoffice.
- `src/features/<nombre>`: una carpeta por tema. Sitio: `content`, `site`, `home`, `contact`, `inquiry`, `intake`, `survey`… Backoffice: `admin-shell` (tema, navegación, piezas comunes), `admin-auth`, `admin-home`, `admin-clients`, `admin-agenda`, `admin-inquiries`, `admin-site`, `admin-advanced`. Adentro: `data/` (lecturas server-only), `model/` (tipos, schemas zod, lógica pura), `ui/` (componentes), `actions.ts` (server actions) e `index.ts`, la única puerta de entrada.
- `src/shared`: lo que usan varias features: `supabase/` (clientes), `lib/` (rutas, email, helpers de formularios), `ui/` (formulario público, títulos de sección).
- `src/lib/whatsapp`: integración con la API de WhatsApp (webhook, cola de mensajes).

Reglas (las controla `npm run lint`): archivos en kebab-case; las rutas (sitio y admin) importan `@/features/<nombre>`, nunca archivos internos ni Supabase; una feature usa otra solo por su `index.ts`; `shared/` no depende de features. Ver `docs/specs/008-limpieza-sitio-publico.md` y `docs/specs/009-estilo-y-estructura-admin.md`.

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
   - En **Authentication → URL Configuration**, configurar el Site URL y permitir `/admin/auth/callback` para local, preview y producción.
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

La home muestra una única instancia del widget gratuito de EmbedSocial. El botón del bloque y la ruta heredada `/testimonios` redirigen al perfil público de Google, por lo que no se carga un segundo widget.

1. Crear un widget gratuito en [EmbedSocial](https://embedsocial.com/free-google-reviews-widget/) y conectar la cuenta que administra el perfil comercial de Google.
2. Configurarlo en español como carrusel, con lazy loading y la opción para SPA/Ajax habilitada.
3. Copiar únicamente el valor `data-ref` del código JavaScript generado para el widget AI (`embedsocial-hashtag`) y configurar:
   - `NEXT_PUBLIC_EMBEDSOCIAL_WIDGET_REF`
   - `NEXT_PUBLIC_GOOGLE_REVIEWS_URL` con el enlace HTTPS al perfil público de Google.
4. Agregar ambas variables en local y en la app de Hostinger.

El plan gratuito informado por EmbedSocial admite 500 visualizaciones mensuales. Como el widget está en la home, conviene controlar ese consumo durante el primer mes. Los testimonios manuales permanecen en Supabase y en `/admin` como respaldo, pero no se muestran públicamente. Si el widget no está configurado o su script falla, la home conserva el mensaje y el enlace directo a Google cuando esté configurado.

## Deploy en Hostinger

Hostinger aloja el sitio (app Node.js) y el correo. Los headers de seguridad están en `next.config.ts` y `/api/health` sirve para las pruebas de humo.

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
