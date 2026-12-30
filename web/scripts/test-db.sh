#!/usr/bin/env bash
# Prueba el esquema en un Postgres limpio con PostGIS: aplica cada migración en una sola transacción (como Supabase),
# carga seed.sql y ejecuta supabase/tests/. Crea y borra sus propias bases de datos («mapin_test_*»).
# La conexión va en las variables de siempre: PGHOST, PGUSER, PGPASSWORD… No usarlo contra el Supabase real.
#
# En las pruebas, cada «select 'qué se comprueba', condición» tiene que dar verdadero: una sola falsa o nula hace fallar todo.
set -euo pipefail
cd "$(dirname "$0")/../supabase"
export PGDATABASE=postgres PGOPTIONS="--client-min-messages=warning"

BASE=mapin_test_base
new_db() { # nombre [plantilla]
  psql -qX -c "drop database if exists $1" -c "create database $1 ${2:+template $2}"
  # En Supabase, extensions está en el search_path.
  psql -qX -c "alter database $1 set search_path = public, extensions"
}
cleanup() {
  for db in $BASE mapin_test_run; do psql -qX -c "drop database if exists $db" || true; done
}
trap cleanup EXIT

new_db $BASE
psql -qX -v ON_ERROR_STOP=1 -d $BASE -f tests/shim.sql >/dev/null
for f in migrations/*.sql; do
  echo "migración $f"
  psql -qX -1 -v ON_ERROR_STOP=1 -d $BASE -f "$f" >/dev/null
done
psql -qX -v ON_ERROR_STOP=1 -d $BASE -f seed.sql >/dev/null

failed=0
run() { # una o varias pruebas seguidas en la misma base
  new_db mapin_test_run $BASE
  for t in "$@"; do
    if ! out=$(psql -qXAt -v ON_ERROR_STOP=1 -d mapin_test_run -f "tests/$t.sql" 2>&1); then
      echo "✗ $t"; echo "$out" | tail -5; failed=1; return
    fi
    if bad=$(grep -E '\|f?(\||$)' <<<"$out"); then
      echo "✗ $t"; echo "$bad"; failed=1
    else
      echo "✓ $t ($(grep -cE '\|t(\||$)' <<<"$out") comprobaciones)"
    fi
  done
}
run check_in_smoke
run visitas_smoke
run publico_smoke
run consent_smoke
run informes_smoke
# Estas tres van en orden sobre la misma base.
run gestion_smoke gestion_importar_smoke gestion_entrada_smoke
exit $failed
