# Primer release de producción

## Antes del deploy

- [ ] Crear el proyecto de Supabase de producción.
- [ ] Aplicar todas las migraciones de `supabase/migrations` en orden.
- [ ] Ejecutar `supabase/seed.sql` una sola vez.
- [ ] Configurar el cliente OAuth de Google y activar el provider Google en Supabase Auth.
- [ ] Agregar las callbacks `/admin/auth/callback` de local y producción a la lista de redirects permitidos de Supabase.
- [ ] Iniciar sesión una primera vez con la cuenta Google elegida y asignar luego el rol `admin` a su perfil.
- [ ] Volver a iniciar sesión y comprobar el alta de MFA.
- [ ] Crear API key de Google Cloud (Places API (New)) y obtener el Place ID del negocio.
- [ ] Configurar en Hostinger (variables de la app Node.js) `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, `GOOGLE_PLACES_API_KEY` y `GOOGLE_PLACE_ID` y `NEXT_PUBLIC_GOOGLE_REVIEWS_URL`.
- [ ] Mantener las variables de PayPal vacías hasta implementar el checkout.
- [ ] Ejecutar `npm ci` y `npm run release:check` con las variables de producción.

## Validación del deploy

- [ ] Confirmar navegación en desktop y móvil.
- [ ] Confirmar que inicio, terapias, cursos, reseñas de Google, sobre mí y contacto cargan sin errores.
- [ ] Confirmar que la home muestra las reseñas de Google en español, con promedio y total.
- [ ] Confirmar que el CTA de la home abre el perfil público de Google en una pestaña nueva.
- [ ] Confirmar que `/testimonios` redirige directamente al perfil público de Google.
- [ ] Quitar temporalmente `GOOGLE_PLACES_API_KEY` y confirmar que el bloque no se rompe y el enlace directo a Google sigue disponible en la home.
- [ ] Configurar cuota diaria y alerta de presupuesto de la API key en Google Cloud.
- [ ] Confirmar que el enlace de novedades y el formulario de contacto abren el formulario correcto.
- [ ] Confirmar que `/admin/login`, callback de Google, enrolamiento MFA, challenge MFA y edición de contenido funcionan.
- [ ] Confirmar que `/api/health` responde HTTP 200 con `checks.database: "ok"`.
- [ ] Confirmar que `/robots.txt` y `/sitemap.xml` usan el dominio de producción.
- [ ] Confirmar que no hay errores de CSP, JavaScript o recursos en la consola del navegador.

## Publicación

- [ ] Verificar que los dominios apex y `www` apuntan a la app en Hostinger y tienen SSL.
- [ ] Reducir temporalmente el TTL DNS antes del cambio, si el proveedor lo permite.
- [ ] Verificar HTTPS, redirección al dominio canónico y las rutas críticas tras cualquier cambio de DNS.
- [ ] Mantener el hosting anterior disponible durante la ventana de observación.

## Rollback

Si falla una ruta crítica, restaurar los registros DNS anteriores o volver al último build sano en Hostinger. Las migraciones de este release son aditivas; no borrar datos durante el rollback.
