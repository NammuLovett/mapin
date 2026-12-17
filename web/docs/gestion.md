# Vista de gestión (backoffice)

Ruta privada `/gestion` (sin indexar). Pensada para que Mapin gestione todas las ciudades y para poder
dar acceso a una institución (ayuntamiento, oficina de turismo) solo a la suya.

## Roles

| Rol | Quién | Qué puede hacer |
| --- | --- | --- |
| Admin Mapin | `profiles.role = 'admin'` | Todas las ciudades. Sitios, eventos, estadísticas, **Personas** y **Equipo**. |
| Editor | `city_staff.role = 'editor'` | Su ciudad: crear y editar sitios y eventos, ver estadísticas. |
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
- Fichas vistas: contador anónimo, sale siempre.

Periodos: 7 días, 30 días, 3 meses, 12 meses, este año o fechas a mano; por día, semana o mes.
Descargas: tres CSV (punto y coma y coma decimal, para Excel) y el informe en PDF con la ventana de imprimir.

## Personas (solo Admin Mapin)

Listado de cuentas para soporte: código, correo, alta, última vez, sellos y si dio permiso de análisis.
Las instituciones nunca ven personas.

## Fuera de la gestión

Las API de Mapin (eventos y las que vengan) se venden y gestionan aparte.
Tampoco están aquí: fotos (licencia y crédito), traducción al inglés, comercios (ventaja y PIN) y campañas.

## Modo demo

Sin variables de Supabase: catálogo de ejemplo, cambios guardados en el navegador (`localStorage`),
estadísticas y cuentas **simuladas** (lo pone en pantalla) y un selector «Ver como» para probar los tres roles.

## Pendiente

- Aplicar la migración `20261217230000_gestion.sql` en Supabase y nombrar el primer Admin Mapin.
- Con Supabase activado, el mapa público lee de la base de datos: lo editado aquí sale en el mapa.
  En modo demo, lo editado solo se ve en la gestión.
