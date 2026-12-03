# 008 – Nuevo estilo del dashboard (inicio y navegación)

Prototipo visual aprobado (datos de ejemplo): https://claude.ai/artifact/NHbvhTzwRSzwDtik7kvFYu

## Objetivo

Renovar la cara del admin para que Serenella lo sienta cálido y simple, y lo use sobre todo desde el celular. Esta spec cubre el **estilo base** y la **pantalla de inicio**. Clientes, agenda y notas siguen el mismo estilo, cada una con su propia spec.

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

| Variable | Claro | Oscuro |
|---|---|---|
| Fondo | `#f8f4ee` | `#1c1a17` |
| Tarjeta | `#ffffff` | `#26231f` |
| Suave (íconos, fondos secundarios) | `#f1ebe2` | `#2f2b26` |
| Texto | `#222222` | `#f4efe8` |
| Texto secundario | `#555049` | `#cfc8bd` |
| Texto apagado | `#8a847b` | `#9a9388` |
| Línea | `#e8e0d4` | `#3a352f` |
| Acento (naranja de marca, `$color-accent`) | `#ff7453` | `#ff7453` |
| Acento suave | `#ffe9e2` | `#3b2a24` |
| Texto sobre acento | `#ffffff` | `#1c1a17` |
| Éxito / aviso (fondo y texto) | `#effaf4` / `#27734b`, `#fff5e7` / `#956119` | `#1f2e26` / `#7bd6a4`, `#322a1b` / `#f0c27a` |

Los valores salen del prototipo. Los colores de peligro ya existentes en `src/styles/_admin-tokens.scss` también necesitan versión oscura.

### Resto del estilo

- Tipografía: DM Sans (400, 500, 700), sin serif. Títulos 26 px, secciones 18 px, texto 16 px, notas chicas 12–14 px.
- Tarjetas con bordes muy redondeados (≈ 22 px) y sin sombra fuerte. Botones principales de alto mínimo 56 px.
- Los tokens van en `src/styles/_admin-tokens.scss`. No se toca el sitio público.

## UX

Una tarea por pantalla, castellano simple, mobile first, sin jerga técnica.

### Navegación

Barra inferior flotante, con forma de píldora, de cuatro accesos: **Inicio, Clientes, Agenda, Más**. La pestaña activa se resalta con el acento suave. Respeta el área segura del celular. En pantallas anchas (escritorio) se mantiene centrada, con ancho máximo de 420 px para el contenido del inicio.

### Inicio

De arriba hacia abajo:

1. Saludo "Buen día, Serenella" (según la hora: buen día, buenas tardes, buenas noches) y la fecha.
2. Dos botones grandes: **Nueva sesión** (acento) y **Nuevo cliente**.
3. **Sesiones de hoy**: hora grande, duración, nombre del cliente y tipo de sesión. La sesión en curso lleva borde naranja y la etiqueta "Ahora". Cada tarjeta abre la ficha del cliente. Enlace "Ver semana".
4. **Para hacer**: notas sin escribir de sesiones pasadas, y clientes sin próximo turno (aviso a las 3 semanas, ajustable más adelante).

Estados:
- **Sin sesiones hoy**: tarjeta "Hoy no tenés sesiones" con el botón "Nueva sesión".
- **Sin pendientes**: se oculta la sección "Para hacer".
- **Cargando**: tarjetas con fondo suave, sin saltos de diseño.

Textos: sin las palabras slug, SEO, status ni similares. Los estados se muestran como etiquetas ("Ahora", "Pendiente").

## Fuera de alcance

- Pantallas de clientes, agenda y notas (cada una con su spec).
- Conexión con Google Calendar. Va en una spec aparte, en tres pasos: solo lectura, del backoffice a Google, ambos sentidos. Mientras tanto el inicio lee las sesiones propias de la app.
- Cambios en el sitio público.
- Métricas o gráficos.

## Criterios de aceptación

- [ ] El admin tiene modo claro y modo oscuro. Todas las variables de color están definidas para los dos y ningún componente usa un color fijo.
- [ ] El modo claro es el que se ve por defecto si el dispositivo no indica otra preferencia.
- [ ] En "Más" se puede elegir Claro, Oscuro o Automático, y la elección se recuerda.
- [ ] El inicio coincide con el prototipo en los dos modos, en un ancho de 390 px, sin scroll horizontal.
- [ ] La barra inferior tiene cuatro accesos y no tapa el contenido ni el botón de la pestaña activa.
- [ ] Los estados vacío y de carga están resueltos.
- [ ] Texto principal con contraste AA en ambos modos.
- [ ] Ninguna ruta pública ni log muestra datos de clientes. El inicio solo carga con sesión de admin (RLS solo-admin).
- [ ] `npm run check` pasa.

## Plan de implementación (pendiente, no iniciado)

Estado actual del admin, relevado antes de planificar:
- `src/app/admin/AdminDashboardShell.tsx`: menú lateral en escritorio y barra inferior en celular, con seis accesos (Inicio, Clientes, Consultas, Sesiones, Mi sitio, Avanzado).
- `src/app/admin/admin.module.scss` (1091 líneas): usa variables SCSS fijas (`$color-*`, 79 usos) y 19 `rgba()`. Los colores base `$color-ink`, `$color-soft` y `$color-surface` vienen de `src/styles/_tokens.scss`, que también usa el sitio público. 23 archivos importan este módulo.
- `src/app/admin/(panel)/page.tsx`: el inicio ya muestra métricas, "Hace tiempo que no vienen", opiniones y rankings. No tiene "Sesiones de hoy" ni "Para hacer".

Pasos, cada uno en su commit:

1. **Colores como variables CSS (claro y oscuro).** En `_admin-tokens.scss`, definir las variables de la tabla de esta spec bajo un selector propio del admin (para no afectar el sitio público), con el bloque claro por defecto, el oscuro por `prefers-color-scheme` y `[data-theme]`. Mantener los nombres `$color-*` apuntando a `var(--...)`, así los 79 usos no cambian. Reemplazar los 19 `rgba()` por variables. Agregar versión oscura de los colores de peligro.
2. **Selector de tema.** Claro / Oscuro / Automático en "Más", guardado en `localStorage` y aplicado con un script mínimo en el layout del admin para evitar el parpadeo al cargar.
3. **Navegación.** En celular, barra inferior flotante de cuatro accesos: Inicio, Clientes, Agenda, Más. "Más" reúne Consultas, Mi sitio, Avanzado (solo dueña), selector de tema y cerrar sesión. En escritorio se conserva el menú lateral, con los mismos colores nuevos.
4. **Inicio.** Aplicar el nuevo estilo y agregar "Sesiones de hoy" y "Para hacer" arriba de lo que ya existe. Requiere una consulta de sesiones del día en `src/lib/admin/dashboard.ts` y su estado vacío. Las métricas actuales quedan debajo.
5. **Verificación.** Revisar todas las pantallas del admin en claro y oscuro a 390 px, y correr `npm run check`.

Decidido: "Sesiones" pasa a llamarse **"Agenda"** en el menú y en los títulos de pantalla. La ruta `/admin/sesiones` no cambia por ahora.

Decisiones abiertas:
- ¿"Registrar sesión" (hoy) reemplaza a "Nueva sesión" del prototipo, o conviven? Propuesta: mantener "Registrar sesión" hasta que exista la agenda con turnos futuros.
- La tipografía DM Sans se carga con `next/font` solo en el admin.
