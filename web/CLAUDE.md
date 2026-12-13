# Mapin v2

## Proyecto
Mapin es una guía de ciudad gamificada, al estilo de USE-IT pero jugable: visitas sitios, consigues sellos
(por GPS, al estar en el sitio) y completas barrios hasta subir de nivel (Turista → Explorador → Vecino → Caballa de honor).
Ciudad piloto: Ceuta; después Jerez. Público: jóvenes de 18 a 30 (Erasmus, recién llegados, turistas) y vecinos.
Objetivo: entrar en un programa de apoyo a startups de Ceuta (El Ángulo / Ceuta Open Future o la Cámara de Comercio) cuando el producto esté redondo. Dueño: Nammu, a título personal. Acción principal: abrir el mapa y conseguir el primer sello.

## Stack y comandos
- Next.js 16 (App Router, `cacheComponents`), TypeScript, Tailwind 4, Motion, MapLibre + OpenFreeMap,
  Supabase (Postgres/PostGIS, auth anónima, RLS). PWA mobile-first. Alojado en Vercel, carpeta raíz `web/`.
- Desarrollo: `npm run dev`
- Comprobar: `npm run typecheck && npm run lint && npm test && npm run build`
- Navegador: Playwright a 375, 768 y 1440 px; axe-core y Lighthouse móvil contra `npx next start`.
- Desplegar: push a la rama `v2` crea una vista previa en Vercel. Producción solo con el visto bueno de Nammu.

## Estructura
- `src/app/[lang]/`: web pública en es/en (portada, login, legal). Textos en `src/i18n/{es,en}.ts`.
- `src/app/(app)/`: la app (mapa, mis sellos, ficha de lugar). Menú en `src/components/app-nav.tsx`.
- `src/components/landing/` y `src/components/bits/`: portada y componentes copiados de React Bits (MIT + Commons Clause, con crédito en cada archivo).
- `src/lib/`: reglas de sellado, niveles (`progress.ts`), recomendaciones, tiempo AEMET.
- `src/data/ceuta.ts`: catálogo de la ciudad. `supabase/`: esquema, RLS y `seed.sql` (`npm run seed:gen`).
- Sin variables de Supabase la app funciona en modo demo con `localStorage`.

## Fuentes de verdad
- `PRODUCT.md`: producto, público, tono.
- `DESIGN.md`: tokens y componentes, sacados de la guía de estilo de Nammu en Figma (archivo ZiYvcG46mOt17m8QPPaK1r, página «Guía de estilo»). Manda sobre cualquier skill.
- La guía de Figma es el mínimo: las skills (Impeccable, Emil Kowalski, Taste) sirven para mejorarla, no para sustituirla.

## Reglas
1. Usar solo colores y fuentes de `DESIGN.md` (Lato; Caveat solo para notas a mano decorativas, con sus reglas en DESIGN.md; verde #00AC8D, texto verde #007A64, botón #00866E, noche #293241, menta #E1F9F4). Nada de estilos inventados: Nammu ya rechazó tres.
2. Para enseñar una propuesta visual, mandar capturas o una vista previa. Nammu no elige estilos a partir de texto.
3. Todo texto visible va en los diccionarios es/en, nunca escrito en el componente.
4. Nunca inventar horarios, precios, teléfonos ni datos históricos: `[PENDIENTE: dato]`.
5. Nada de estrellas ni reseñas negativas, ni publicidad encubierta: «nadie paga por salir en el mapa».
6. Sellar solo pasa por la función SQL `check_in()` (radio GPS u honor solo en costumbres; el QR no sella desde el 13-12-2026). La ubicación se pide solo al pulsar «¡Estoy aquí!».
7. Sin claves en el repositorio; solo la URL de Supabase en `.env.example`.
8. Contraste AA: el verde #00AC8D no sirve para texto sobre blanco (2,9:1); usar #007A64.
9. Zonas táctiles de 44 px como mínimo, también los pines del mapa.
10. No tocar `main` ni el PHP antiguo de la raíz del repositorio.

## Movimiento
Expresivo solo en momentos de juego (sello que cae, barrio completo, subida de nivel) y en la portada con React Bits.
Discreto en el resto (150-300 ms). Con `prefers-reduced-motion`: solo fundidos, nada que se desplace o gire.
Lo que se mueva en bucle más de 5 s lleva botón de pausa.

## Terminado significa
- `npm run typecheck`, `lint`, `test` y `build` sin errores (pegar la salida).
- Playwright a 375/768/1440 en todas las pantallas tocadas: sin desbordamiento horizontal ni errores de consola.
- axe: 0 errores. Lighthouse móvil: rendimiento ≥ 90, accesibilidad/buenas prácticas/SEO ≥ 95, LCP ≤ 2,5 s, CLS ≤ 0,1.
- `/impeccable audit` sin hallazgos críticos ni altos.
- Si un umbral no se cumple, decirlo con la cifra y la causa. No dar nada por bueno sin pegar la evidencia.

## Preguntar antes de
- Cambiar reglas de sellado, niveles o antitrampas.
- Recoger datos nuevos de usuarios o añadir analítica (el perfilado necesita consentimiento aparte y revocable).
- Instalar herramientas, conectores o dependencias nuevas.
- Tocar Supabase o Vercel de producción, o hacer merge.

## Documentos de consulta
- Guía de flujo y checklist: `config-skills-diseno.md` (archivos del proyecto). Secciones 8 (accesibilidad), 9 (umbrales) y 11 (app).
- Antes de tocar interfaz: `PRODUCT.md` y `DESIGN.md`.

## Mentores por área
Seis revisores en `.claude/agents/mentor-*.md` (tecnología, legal, economía, comunicación, producto y juego,
turismo e instituciones), con contexto común en `docs/mentores/CONTEXTO.md`. Solo leen y proponen.
`/mentoria` los lanza en paralelo y guarda el informe en `docs/mentores/informe-AAAA-MM-DD.md`.
El diseño visual no es suyo: sigue en el flujo de `config-skills-diseno.md`.
