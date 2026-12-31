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

Pasa sola cada 12 s, pide datos nuevos cada 15 min (cada 2 min si falta algún bloque o está obsoleto) y se recarga cada 6 h. La tarjeta del mapa también pide datos actualizados sin recargar la página.

## Resiliencia de AEMET
- Tiempo, playa y Estrecho son independientes. En producción no se inventan valores: cada bloque indica ausencia, hora de consulta en Ceuta o antigüedad. Un campo ausente se muestra como un guion, no como cero.
- La hora es de **consulta**, no de emisión de AEMET. Se considera no vigente a partir de 75 min o al cambiar el día local (o si la fecha de predicción explícita no corresponde al día actual). En el mismo montaje, si una fuente falla se conserva su último dato real con la etiqueta «No vigente»; al recargar la página no se conserva en disco. No se usa un dato obsoleto en propuestas ni avisos actuales.
- Caché independiente: éxito revalida a 1 h y expira a 75 min; fallo revalida a 60 s y expira a 120 s. Cada paso de OpenData tiene timeout de 8 s. Si falta información, permanece la agenda y la selección turística general; no se prescribe una playa por viento sin datos favorables de oleaje de ambos tramos. El aviso de Mapin solo usa umbrales de datos vigentes, nunca confirma horarios ni cancelaciones.
- Únicamente `?ejemplo=lluvia|temporal` activa una simulación visible, en ES y EN; no consulta AEMET ni mezcla ejemplos con datos reales o mapas de PORTUS. El QR siempre apunta al mapa normal.
- Contrato de pruebas: `npm test` (incluye `tests/aemet-resilience.test.ts`), `npm run typecheck`, `npm run lint`, `npm run build`. En una instalación de revisión con clave, comparar tres bloques con AEMET real, provocar una caída de un solo endpoint, esperar la consulta de recuperación y comprobar que el aviso y la selección de propuestas usan datos vigentes; revisar los idiomas, las diapositivas y el QR a 1920×1080 y 1366×768. No activar PORTUS.
La tarjeta «Ahora mismo en Ceuta» del mapa usa la misma lógica (`src/lib/now.ts`, `src/lib/sea.ts`, `src/lib/coast.ts`) y los mismos textos (`src/i18n/screen.ts`).

## Parámetros
- `/pantalla`: alterna español e inglés en cada vuelta.
- `?idioma=es` o `?idioma=en`: idioma fijo.
- `?ejemplo=lluvia` o `?ejemplo=temporal`: datos de ejemplo, rotulados como tales, para enseñar en una reunión cómo cambia.

## Pendiente
- **PORTUS** (Puertos del Estado): hay mapas de oleaje y de nivel del mar/mareas listos (`src/lib/portus.ts`), **apagados**. Usarlos supone aceptar el aviso legal de PORTUS y su guía pide avisar del uso a webmaster@puertos.es (https://portus.puertos.es/Portus/docs/widgets.pdf). Cuando Nammu lo haga: `NEXT_PUBLIC_PORTUS_WIDGETS=1` en Vercel y salen como dos diapositivas más.
- **Formato de AEMET playas y costera**: el código lee las respuestas de forma tolerante, pero no se ha podido probar contra la API real desde el entorno de desarrollo (AEMET bloqueado). Si algo no llega, la pantalla identifica el bloque ausente u obsoleto; revisar en la vista previa de Vercel, que sí tiene la clave.
- **Dominio del QR**: si cambia el dominio, regenerar el SVG (paquete `qrcode` en una carpeta temporal, no es dependencia del proyecto):
  `npx -y qrcode -t svg -o public/img/qr-mapa.svg -d "#293241" -l "#ffffff" -q 2 https://NUEVO-DOMINIO/mapa`
- **Helicóptero**: falta confirmar el operador actual antes de nombrarlo.
- Qué playa va mejor con levante o con poniente sigue siendo una suposición (ver `contenido-ceuta.md`).

## Rama de revisión sin despliegue
La rama `gpt/aemet-resilience` se excluye expresamente de despliegues automáticos en
`vercel.json` (tanto en la raíz del repositorio como en `web/`, raíz de la aplicación).
Es el único patrón desactivado; no cambia el comportamiento de `v2` ni de otras ramas.
No abrir un despliegue manual, no fusionar y no quitar esta exclusión en la rama de revisión.
La prueba con AEMET real y los tamaños de pantalla se hará únicamente en un entorno autorizado;
la vista previa de Vercel no debe crearse para esta PR.

### Revisión solicitada
- Ejecutar `npm test`, `npm run typecheck`, `npm run lint` y `npm run build` desde `web/`.
- Reproducir caída total y parcial, recuperación, la etiqueta de última consulta y no vigencia,
  los avisos con datos vigentes, ES/EN y el QR a `/mapa`.
- Confirmar que las muestras solo se muestran en las demos explícitas y no se usan en producción.
- Comprobar el aspecto en tele a 1920×1080, a 1366×768 y en móvil, si se dispone de navegador.
- No usar una clave real ni generar despliegues si no se ha autorizado ese entorno.
