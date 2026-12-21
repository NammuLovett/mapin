# Supabase de Mapin

- `migrations/20261221000000_base.sql`: todo el esquema (tablas, RLS y funciones). El 21-12-2026 se unieron aquí las 13 migraciones
  anteriores. A partir de ahora, **cada cambio va en una migración nueva** y la base no se toca una vez aplicada.
- `seed.sql`: catálogo de Ceuta. Se genera con `npm run seed:gen` a partir de `src/data/ceuta.ts`; no se edita a mano.
- `tests/`: pruebas del esquema. `shim.sql` imita lo mínimo de Supabase para un Postgres normal.

## Probar

Con un Postgres que tenga PostGIS (nunca el Supabase real), y `PGHOST`, `PGUSER` y `PGPASSWORD` puestos:

```bash
npm run test:db
```

GitHub lo ejecuta solo en cada PR (`.github/workflows/ci.yml`).

## Aplicar por primera vez en el Supabase real

Solo con el visto bueno de Nammu.

1. Comprobar que está vacío: en el SQL Editor, `select count(*) from pg_tables where schemaname = 'public';` tiene que dar 0.
   Si no da 0, parar: esta base es para un proyecto sin tablas de Mapin.
2. Aplicar la migración (`supabase db push`, o pegarla en el SQL Editor) y después `seed.sql`.
3. Poner a la primera persona administradora a mano: `update public.profiles set role = 'admin' where id = '…';`.
4. Abrir el mapa sin cuenta y comprobar que no sale el aviso de «No hemos podido cargar los últimos cambios».
