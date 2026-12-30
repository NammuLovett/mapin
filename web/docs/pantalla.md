# «Ahora en Ceuta»: pantalla para teles

Página a pantalla completa para la tele de una oficina de turismo o la recepción de un hotel: `/pantalla`.
Referencia 1920×1080; todo escala con la ventana (probado también a 1366×768).

## Qué enseña
- **Tiempo de hoy** (AEMET, predicción diaria del municipio 51001).
- **El mar** en la playa de referencia, La Ribera - El Chorrillo (AEMET predicción de playas, código 5100108): oleaje mañana/tarde, agua, UV.
- **Barcos Ceuta – Algeciras**: estado de la mar y **mar de fondo** en el área de Algeciras-Ceuta (AEMET predicción costera, costa 42). No hay horarios: no existe una fuente abierta y no se inventan.
- **Aviso «posible temporal»** (criterio de Mapin, `src/lib/now.ts`): viento ≥ 39 km/h, mar de fondo ≥ 2 m, «fuerte marejada» o más en el Estrecho, u oleaje «fuerte» en la playa. Solo dice «puede haber cambios, consulta tu naviera». **Nunca** dice que un barco se cancela.
- **Propuestas del día** (`nowTips`): evento en marcha; si llueve o hace calor, museo/sitio a cubierto; con mar fuerte, un mirador; con levante/poniente, la playa buena; y un sitio del día que cambia cada día y es el mismo en todas las pantallas.
- **Hoy y esta semana**: hasta 4 eventos de la agenda.
- **QR** a `https://mapin-sigma.vercel.app/mapa` (`public/img/qr-mapa.svg`).

Pasa sola cada 12 s, pide datos nuevos cada 15 min (AEMET va cacheado 1 h) y se recarga cada 6 h.
La tarjeta «Ahora mismo en Ceuta» del mapa usa la misma lógica (`src/lib/now.ts`, `src/lib/sea.ts`, `src/lib/coast.ts`) y los mismos textos (`src/i18n/screen.ts`).

## Parámetros
- `/pantalla`: alterna español e inglés en cada vuelta.
- `?idioma=es` o `?idioma=en`: idioma fijo.
- `?ejemplo=lluvia` o `?ejemplo=temporal`: datos de ejemplo, rotulados como tales, para enseñar en una reunión cómo cambia.

## Pendiente
- **PORTUS** (Puertos del Estado): hay mapas de oleaje y de nivel del mar/mareas listos (`src/lib/portus.ts`), **apagados**. Usarlos supone aceptar el aviso legal de PORTUS y su guía pide avisar del uso a webmaster@puertos.es (https://portus.puertos.es/Portus/docs/widgets.pdf). Cuando Nammu lo haga: `NEXT_PUBLIC_PORTUS_WIDGETS=1` en Vercel y salen como dos diapositivas más.
- **Formato de AEMET playas y costera**: el código lee las respuestas de forma tolerante, pero no se ha podido probar contra la API real desde el entorno de desarrollo (AEMET bloqueado). Si algo no llega, la pantalla oculta ese bloque; revisar en la vista previa de Vercel, que sí tiene la clave.
- **Dominio del QR**: si cambia el dominio, regenerar el SVG (paquete `qrcode` en una carpeta temporal, no es dependencia del proyecto):
  `npx -y qrcode -t svg -o public/img/qr-mapa.svg -d "#293241" -l "#ffffff" -q 2 https://NUEVO-DOMINIO/mapa`
- **Helicóptero**: falta confirmar el operador actual antes de nombrarlo.
- Qué playa va mejor con levante o con poniente sigue siendo una suposición (ver `contenido-ceuta.md`).
