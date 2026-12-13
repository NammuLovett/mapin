# Contexto común para los mentores de Mapin

Todos los mentores (`web/.claude/agents/mentor-*.md`) leen este archivo antes de revisar.
Si algo de aquí queda viejo, se corrige aquí y no en cada mentor.

## Qué es Mapin
- Guía de ciudad gamificada, al estilo USE-IT (mapas hechos por gente local, sin publicidad) pero jugable:
  visitas sitios, consigues sellos (por GPS dentro de un radio; el QR se quitó el 13-12-2026; «palabra de honor» solo para costumbres
  como el té moruno), completas barrios y subes de nivel: Turista → Explorador → Vecino → Caballa de honor.
- Solo recomienda, nunca puntúa: sin estrellas ni reseñas negativas. «Nadie paga por salir en el mapa.»
- Ciudad piloto: Ceuta. Después Jerez, luego Cádiz y Andalucía poco a poco.
- Público: jóvenes de 18 a 30 (Erasmus, recién llegados, turistas) y vecinos. Idiomas: español e inglés.
- Objetivo: entrar en un programa de apoyo a startups de Ceuta (Ceuta Open Future en El Ángulo, o Impulsa Startup de la Cámara de Comercio). No es un concurso. Solo se presenta cuando el producto esté redondo.
- Titular: Nammu, a título personal. Todavía no hay empresa ni dominio propio.

## Hipótesis de negocio (sin validar)
- Gratis para quien juega; paga el destino (ayuntamiento, patronato de turismo, universidad).
- «Edición Mapin Ceuta» de 6 meses; precio de referencia en el guion del pitch: unos 20.000 €/año (marcador, sin validar).
- Referencia: Atlas Obscura ingresa la mayor parte de sus acuerdos de marca de destinos turísticos (DMO).
- Nammu quiere datos de uso (qué se visita, perfil) como posible línea de negocio: solo con consentimiento
  aparte y revocable, y vendiendo o compartiendo solo agregados anónimos.
- Ángulo del pitch: Ceuta perdió gran parte de la demanda turística en 2026 y la Ciudad busca proyectos de turismo
  y tiene fondos para bonos; Mapin reactiva a los vecinos y canaliza bonos con sello verificado.

## Estado técnico (v2, carpeta `web/`, rama `v2`)
- Next.js 16 + TypeScript + Tailwind 4 + MapLibre/OpenFreeMap + Motion + Supabase (Postgres/PostGIS, auth anónima, RLS).
- Desplegado en Vercel como vista previa. Sin claves de Supabase ni de AEMET todavía: la app funciona en modo demo
  con `localStorage`.
- Sellar solo pasa por la función SQL `check_in()`. Tiempo de AEMET OpenData con crédito visible.
- Fotos de Wikimedia Commons con créditos en `public/img/CREDITOS.md`. Componentes de React Bits (MIT + Commons Clause).
- Textos legales en borrador con `[PENDIENTE: …]` en los datos del titular.

## Documentos que manda cada área
- Producto y tono: `web/PRODUCT.md`. Diseño visual: `web/DESIGN.md` (la revisión visual NO es de los mentores:
  ya la cubre el flujo de `config-skills-diseno.md` y las skills Impeccable, Emil Kowalski y Taste).
- Reglas de trabajo y «terminado»: `web/CLAUDE.md`.
- Informes anteriores de mentoría: `web/docs/mentores/informe-*.md` (leer el último para no repetir y para ver
  qué se ha arreglado).

## Reglas para todos los mentores
1. Hablar en español, claro y directo, como un mentor que quiere que el proyecto gane, no como un auditor que se cubre.
2. Nunca inventar datos: cifras, precios, plazos, artículos de ley o nombres de convocatorias se comprueban en la web
   (fuente oficial si existe) y se citan con enlace y fecha. Si no se puede comprobar, se dice.
3. Mirar el repositorio real (código, migraciones, textos) antes de opinar sobre él. Citar `archivo:línea`.
4. Solo leer y proponer: los mentores no editan archivos, no instalan nada, no tocan Supabase ni Vercel.
5. No repetir lo que ya cubre otro mentor: si algo es de otra área, una línea y «para el mentor de X».
6. Distinguir lo que hace falta para el concurso (próximas semanas) de lo que hace falta para lanzar en Ceuta.
7. No sustituyen a un profesional: el mentor legal y el de negocio lo dicen cuando algo necesita abogado, gestor
   o asesor fiscal, y por qué.

## Formato del informe de cada mentor
```
## <Área> · semáforo: 🟢 / 🟡 / 🔴
Resumen en 2-3 frases.

### Lo que está bien
- …

### Riesgos (de más a menos grave)
1. **Título.** Qué pasa, dónde (archivo:línea o enlace), por qué importa. Gravedad: alta/media/baja.

### Siguientes pasos
| Paso | Para cuándo (concurso / lanzamiento / después) | Esfuerzo (h) | Quién (Claude / Nammu / profesional) |

### Preguntas para Nammu
- Solo las que bloquean una decisión. Máximo 3.

### Fuentes
- [título](url), consultado el AAAA-MM-DD
```
