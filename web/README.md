# Mapin v2 · web

Mapin es el mapa ilustrado de tu ciudad hecho por gente de aquí, que se va completando al visitarla.
Piloto: **Ceuta**. Esta carpeta es la v2 (la versión PHP de 2023 sigue en la raíz del repo, sin tocar).

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind 4 · MapLibre GL + OpenFreeMap · Motion (antes Framer Motion) · Supabase (Postgres + PostGIS, Auth anónima, RLS) · AEMET OpenData · PWA instalable.

## Arrancar

```bash
cd web
npm install
npm run dev        # http://localhost:3000
```

Sin `.env.local` arranca en **modo demo**: catálogo de ejemplo de Ceuta y cartilla guardada en el navegador.
Para probar un sello sin moverte, usa la simulación de ubicación de las herramientas del navegador.

Con Supabase: copia `.env.example` a `.env.local` y rellena la clave publishable.

```bash
npx supabase link --project-ref vjlqynmwbikojxmjktzq
npx supabase db push            # aplica supabase/migrations
psql "$DATABASE_URL" -f supabase/seed.sql   # datos de ejemplo de Ceuta
```

En el panel de Supabase activa **Authentication → Sign In / Providers → Anonymous sign-ins**.

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm test` | Tests de reglas (niveles, check-in, recomendaciones, AEMET) |
| `npm run typecheck` / `lint` | Tipos y ESLint |
| `npm run seed:gen` | Regenera `supabase/seed.sql` desde `src/data/ceuta.ts` |

## Cómo está hecho

```
src/
  app/[lang]/     web pública en es/en: portada, /login, /privacy, /legal ("/" redirige según el idioma)
  app/(app)/      la app: /mapa, /lugar/[slug], /cartilla, /auth/callback (/q/[slug] redirige a /lugar/[slug])
  i18n/           diccionarios es.ts y en.ts (ningún texto visible fuera de ellos en la web pública)
  components/     PassportProvider (estado de la cartilla), mapa, check-in, celebración
  data/ceuta.ts   datos de ejemplo (coordenadas aproximadas: revisar)
  lib/
    types.ts            modelo de dominio
    checkin-rules.ts    reglas antipicaresca (copia de la función SQL check_in)
    progress.ts         sellos, colecciones y niveles (copia de la función SQL level_for)
    recommend.ts        "Ahora mismo": cercanía + tiempo + viento
    weather.ts          AEMET OpenData (previsión cacheada 1 h, "Fuente: AEMET")
    store/              cartilla en localStorage (demo) o en Supabase
supabase/
  migrations/     esquema, RLS y funciones (check_in, level_for, city_catalog)
  seed.sql        generado; no editar a mano
  tests/          prueba de humo de check_in()
```

**Sellar:** el botón «¡Estoy aquí!» de la ficha valida con `check_in()` en Supabase que estás dentro del
radio GPS del lugar (crea una sesión anónima si hace falta) y da el sello con la animación. El sellado por QR se
quitó el 13-12-2026 porque una foto del cartel permitía sellar desde casa; `/q/<lugar>` redirige a la ficha.
Las costumbres («Tómate un té moruno») se marcan por honor.

**Cuenta real sin perder sellos:** la app empieza con sesión anónima. Al pedir el enlace mágico desde
`/login`, si el móvil ya tiene sesión anónima se le añade el correo (`updateUser`): es el mismo usuario y
conserva sellos y nivel. Sin sesión, o si el correo ya tiene cuenta, se usa `signInWithOtp`. Al completar un
barrio, la celebración ofrece crear la cuenta. En Supabase hay que añadir `<dominio>/auth/callback` a las
Redirect URLs.

**Datos de uso:** el análisis de uso necesita un consentimiento aparte (`set_consent`), nunca premarcado y
revocable desde `/privacy`, donde también se puede borrar la cuenta (`delete_my_account`). Solo la vista
`analytics_check_ins` (sin identidad y filtrada por consentimiento) sirve para estadísticas.

**Tipos de lugar:** `fixed` (curado), `community` (propuesto por Vecinos, pasa a revisión con 3
recomendaciones de nivel Vecino), `event` (solo se sella mientras está en curso) y `custom` (costumbre).

**Seguridad:** los check-ins solo se crean desde la función `check_in()` (security definer), que exige estar dentro del radio GPS;
recomendar exige haber hecho check-in. Las claves van en variables de
entorno, nunca en el código.
