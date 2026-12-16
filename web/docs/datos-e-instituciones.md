# Cuentas, actividad e informes para instituciones

Diseño del 15-12-2026. Migración: `supabase/migrations/20261215000000_cuentas_actividad_informes.sql`.
Prueba: `supabase/tests/informes_smoke.sql`.

## Qué se guarda de cada persona

| Dato | Tabla | Para qué | Base legal |
|---|---|---|---|
| Cuenta (anónima o con correo) | `auth.users`, `profiles` | Entrar y guardar sellos | Servicio |
| Sellos, nivel, sellos especiales | `check_ins`, `user_levels`, `user_stamps` | El juego | Servicio |
| Gustos («¿Qué te gusta?») | `user_likes` | Recomendar; no perderlos al cambiar de móvil | Servicio (los marca ella) |
| Rutas empezadas y terminadas | `route_runs` | Progreso; saber cuántas se acaban | Servicio |
| Nombre visible (opcional) | `profiles.display_name` | Llamarla por su nombre | Servicio |
| Tipo de visitante, país, comunidad, franja de edad | `profiles.*` | Solo estadísticas | Consentimiento `usage_profile` |
| Fichas vistas | `place_views` (sin usuario) | Interés por sitio | No es dato personal |

Reglas en la base de datos, no en el cliente:
- Sin consentimiento, `profiles_guard` vacía los cuatro datos de estadísticas; `set_consent(false)` los borra.
- `export_my_data()` devuelve todo lo de la persona (acceso y portabilidad); `delete_my_account()` lo borra en cascada.
- `purge_inactive_anonymous(12)` borra cuentas sin correo y sin actividad en 12 meses (programar con pg_cron).

## Informes para instituciones

`institution_report(ciudad, desde, hasta, destinatario, k)`: solo la ejecuta `service_role` y guarda cada
entrega en `report_exports`. Devuelve JSON con:

- resumen (personas, sellos, personas que repiten, media de sitios), sitios por personas y fichas vistas,
  barrios por mes, día de la semana × franja del día, tipo de visitante, países, comunidades, edades,
  flujos entre barrios el mismo día, rutas empezadas/terminadas, gustos.

Garantías: solo personas con consentimiento; ninguna casilla con menos de k personas (k ≥ 10, no se puede
bajar); sin horas exactas ni identificadores; cada dimensión del perfil por separado (no se cruzan edad × país).

## Cobrar por los informes
Nammu (16-12-2026) eligió mencionarlo ya, de forma suave: «Más información» y la política dicen que las
instituciones pueden pagar a Mapin por preparar los informes. Así no hay que volver a pedir el permiso si se
empieza a cobrar. Si cambia el uso (otros destinatarios, datos de una persona), actualizar la política,
subir `policyVersion` y avisar antes.

## Pendiente
Decisiones de Nammu y revisión legal: ver el documento de diseño enlazado en el PR.
