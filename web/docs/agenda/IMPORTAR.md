# Importar eventos de Ceuta a la agenda

Procedimiento del repaso de la agenda (tarea programada, lunes y viernes por la tarde). **Nada entra en la agenda
sin el visto bueno de Nammu**. Hay dos caminos, según dónde viva la agenda:

- **Con la base de datos conectada** (existen las variables `MAPIN_INTAKE_URL` y `MAPIN_INTAKE_KEY` en el entorno): los eventos se
  mandan a la bandeja «Propuestas» de la gestión y Nammu los acepta allí. El mapa lee de la base de datos, así que un
  cambio en `ceuta-eventos.ts` ya no saldría en la app. Ver «Pasos con la base de datos».
- **Sin base de datos** (como hasta ahora): PR contra `v2` que edita `src/data/ceuta-eventos.ts`. Ver «Pasos con PR».

## Fuentes (por orden)

1. **El Faro de Ceuta**: agendas «qué hacer en Ceuta este fin de semana», guías de fiestas y la etiqueta del
   Revellín (`https://elfarodeceuta.es/etiqueta/revellin/`). WordPress, sin restricción en `robots.txt` para artículos.
2. **Ceuta TV** (`ceutatv.com`, sección sociedad/cultura) y **Teleceuta** (`teleceuta.com`).
3. **Agenda Cultural de Andalucía, Ceuta**: `https://www.juntadeandalucia.es/cultura/agendaculturaldeandalucia/ceuta`.
4. **Turismo de Ceuta** (`turismodeceuta.com/blog/`): eventos turísticos sueltos.

No usar: **PatronBase** (cartelera de Cultura), porque su `robots.txt` prohíbe los robots. Solo con permiso escrito de la Ciudad.

Usar WebSearch y WebFetch (el proxy del entorno bloquea `curl` a estos dominios). Leer como mucho una página por
fuente y semana, sin bucles ni descargas masivas.

## Qué entra

- Actos públicos en Ceuta en las **próximas 4 semanas**: fiestas, ferias, conciertos, teatro, mercadillos, deporte
  popular, campañas de comercio local. Abiertos a cualquiera (gratis o con entrada).
- No entran: actos privados, institucionales sin público (plenos, recepciones), cursos con inscripción cerrada,
  ni nada que ya esté en `src/data/ceuta-eventos.ts` (comparar por nombre, fecha y sitio).

## Reglas de datos (las mismas de CLAUDE.md)

- Copiar **solo hechos**: nombre, fechas, hora, sitio, precio si se publica. El resumen lo escribimos nosotros, corto,
  en el tono de PRODUCT.md. Nunca copiar párrafos de la noticia.
- Fechas en hora de Ceuta (`+01:00` en invierno, `+02:00` en verano). Sin hora de fin publicada: `endsAt` a las 23:59
  de ese día y `hours` solo con la hora de inicio. Sin hora publicada: `hours: null`.
- Si dos fuentes no coinciden en fecha, hora o sitio, **no se añade**: se apunta en el PR como «dudoso».
- Cada evento lleva en `sources` el enlace de donde sale cada dato.
- Coordenadas: reutilizar las del bloque `V` de `ceuta-eventos.ts`. Un sitio nuevo sin coordenadas fiables se apunta
  en el PR como pendiente y no se añade.
- Añadir el resumen en inglés en `eventosCeutaEn`.

## Pasos con la base de datos

1. Buscar en las fuentes, apuntar candidatos con su enlace. Descartar lo que ya sale en `/agenda` de la app.
2. Escribir los válidos en un archivo JSON fuera del repositorio, una lista con: `name`, `startsAt`, `endsAt`, `venue`,
   `hours`, `summary`, `description`, `location` (`{lat, lng}`) y `sourceUrl`.
3. Repasar sin mandar nada: `npm run agenda:proponer -- eventos.json --probar`.
4. Mandar: `npm run agenda:proponer -- eventos.json`. Lo repetido, lo ya revisado y lo que ya está en el mapa se ignora solo.
5. Avisar a Nammu con el enlace a `/gestion` (pestaña «Propuestas»), cuántos han entrado, y los dudosos y descartados con el motivo.
   Si no hay nada nuevo, no avisar.

La clave se crea en la gestión, «Importar y exportar», con un nombre propio («Repaso de agenda»), y va solo en las variables del
entorno, nunca en el repositorio ni en el PR. El dominio de `MAPIN_INTAKE_URL` tiene que estar permitido en la red del entorno.
La propuesta no lleva la traducción al inglés: de momento la agenda enseña esos eventos en español.

## Pasos con PR

1. `git fetch origin v2` y crear la rama `claude/agenda-AAAA-MM-DD` desde `origin/v2`.
2. Buscar en las fuentes, apuntar candidatos con su enlace.
3. Añadir los válidos a `eventosCeuta` y `eventosCeutaEn`; borrar los eventos que terminaron hace más de 30 días.
4. `npm run seed:gen`, `npm run typecheck && npm run lint && npm test`.
5. PR contra `v2` titulado «Agenda: eventos del DD al DD de MES», con una tabla (evento, fecha, hora, sitio, fuente),
   la lista de dudosos y descartados con el motivo.
6. Si no hay nada nuevo, no abrir PR.
