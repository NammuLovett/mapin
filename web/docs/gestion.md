# Vista de gestión (backoffice)

Ruta privada `/gestion` (sin indexar). Pensada para que Mapin gestione todas las ciudades y para poder
dar acceso a una institución (ayuntamiento, oficina de turismo) solo a la suya.

## Roles

| Rol | Quién | Qué puede hacer |
| --- | --- | --- |
| Admin Mapin | `profiles.role = 'admin'` | Todas las ciudades. Sitios, eventos, estadísticas, **Personas** y **Equipo**. |
| Editor | `city_staff.role = 'editor'` | Su ciudad: crear y editar sitios y eventos, ver estadísticas. |
| Colaborador | `city_staff.role = 'colaborador'` | Su ciudad (p. ej. la oficina de turismo): ve sitios y eventos y **propone** cambios o altas, sueltos o en bloque. No guarda nada directamente. |
| Solo lectura | `city_staff.role = 'lector'` | Su ciudad: verlo todo sin guardar nada. |

Una sola base de datos para todas las ciudades. Lo que ve cada uno lo decide la base de datos
(`can_read_city()` / `can_edit_city()` en las políticas RLS y dentro de cada función `gestion_*`),
no la pantalla. Nadie borra sitios: se archivan. Cada cambio queda en `place_edits` (quién, cuándo y qué campos).

Dar acceso: Equipo → correo + ciudad + rol. La persona tiene que haber entrado una vez en Mapin con ese
correo (enlace mágico). El primer Admin Mapin se pone a mano en Supabase:
`update profiles set role = 'admin' where id = '<uuid>';`

## Estadísticas

Mismas reglas que `institution_report()`:
- Solo cuenta quien ha dado permiso de análisis (`has_consent(..., 'usage_profile')`).
- Todo agregado. Casilla con menos de 10 personas distintas → no se enseña («menos de 10»).
- Perfil (tipo de visitante, país, edad) por separado, nunca cruzado; lo que no llega a 10 va a «Otros».
- Fichas vistas: contador anónimo (una por visitante, sitio y día), sale siempre.
- No cuentan los días en que una persona sella más de 20 sitios distintos (ubicación falsa).

Periodos: 7 días, 30 días, 3 meses, 12 meses, este año o fechas a mano; por día, semana o mes.
Descargas: tres CSV (punto y coma y coma decimal, para Excel) y el informe en PDF con la ventana de imprimir.

## Entrada externa: propuestas

Nada de fuera sale en el mapa sin que un editor lo acepte. Todo cae en la tabla `place_proposals`
y se revisa en **Propuestas** (Aceptar, Revisar en el editor o Rechazar, con nota). Dos caminos:

1. **Colaborador** con cuenta: propone desde la ficha o importando un archivo (`gestion_propose`).
2. **Formulario público** `/proponer` (sin cuenta, sin indexar): cualquiera propone un evento o un sitio
   (`propose_public`, con sesión anónima). Campos limitados (nombre, fechas, lugar, horario, textos, punto
   opcional, enlace a la fuente) y contacto opcional, que solo ve el equipo de la ciudad.
   Límites: 5 al día por persona y 200 al día por ciudad; campo trampa y 3 s mínimos contra robots.
   El enlace y el QR para imprimir están en Importar y exportar.

3. **Entrada automática (API)** `POST /api/propuestas`: para que un formulario que ya exista (p. ej. el de la
   oficina de turismo), una web o una hoja de cálculo manden eventos solos. Cada fuente tiene su clave
   (`intake_keys`, se crea y se quita en Importar y exportar; se guarda solo su huella sha256). La clave va en
   `Authorization: Bearer …`, `X-Mapin-Key` o `?clave=`. Acepta JSON (registro, lista o `{items: […]}`),
   formularios urlencoded/multipart y webhooks `[{label, value}]`, con nombres de campo en español o inglés
   (`src/lib/gestion/intake.ts`). Tolerante: lo que falta lo completa el editor; un envío repetido se ignora
   (también si el evento ya se revisó o ya está en el mapa con el mismo nombre e inicio).
   50 por envío y 300 al día por clave. En modo demo contesta lo que habría propuesto sin guardarlo.

Una propuesta nueva sin punto en el mapa (o un evento sin fechas) no se puede publicar directamente: se completa en el editor.

## Importar y exportar

- **Exportar**: todo en JSON (formato `mapin-sitios` v1, lo mejor para trabajar con una IA) o en CSV para Excel.
- **Plantillas**: JSON con ejemplo y explicación de cada campo dentro (`_ayuda`), y CSV.
- **Importar** JSON o CSV (máximo 500 filas): antes de guardar se ve fila a fila qué es nuevo, qué cambia,
  qué queda igual y qué tiene errores. Basta con traer el `slug` y los campos que cambian; los que no vienen
  no se tocan. Se guarda todo o nada (`gestion_import`); los nuevos sin estado nacen en borrador.
  Un editor también puede mandarlo como propuestas; un colaborador siempre lo manda como propuestas.

Flujo con IA: exportar JSON → pasárselo a la IA con la plantilla y pedirle los cambios → importar lo que devuelva
→ revisar la vista previa → guardar.

## Personas (solo Admin Mapin)

Listado de cuentas para soporte: código, correo, alta, última vez, sellos y si dio permiso de análisis.
Las instituciones nunca ven personas.

## Fuera de la gestión

Las API de Mapin (eventos y las que vengan) se venden y gestionan aparte.
Tampoco están aquí: fotos (licencia y crédito), traducción al inglés, comercios (ventaja y PIN) y campañas.

## Modo demo

Sin variables de Supabase: catálogo de ejemplo, cambios guardados en el navegador (`localStorage`),
estadísticas y cuentas **simuladas** (lo pone en pantalla) y un selector «Ver como» para probar los cuatro roles. Las propuestas del formulario se guardan también en el navegador.

## Pendiente

- Aplicar `supabase/migrations/20261221000000_base.sql` en Supabase (ver `supabase/README.md`) y nombrar el primer Admin Mapin.
- Con Supabase activado, el mapa público lee de la base de datos: lo editado aquí sale en el mapa.
  En modo demo, lo editado solo se ve en la gestión.
- El formulario público guarda nombre y contacto de quien propone (opcional): añadir una línea en la política
  de privacidad antes de abrirlo al público.
