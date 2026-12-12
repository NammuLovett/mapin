# Pasadas de Impeccable (12 dic. 2026)

Orden de la guía (`config-skills-diseno.md`, paso 8): critique → audit → harden → polish.
Impeccable 4.13.8 instalado en `.claude/skills/impeccable`. El detector se ejecutó con
`.claude/skills/impeccable/scripts/impeccable detect <url> --json` contra `npx next start`.
Salidas en bruto: `detect-*.json` en esta carpeta. axe y Lighthouse: `../auditoria/`.

## 1. Critique (antes de los cambios, commit 0066e69)

Dos revisiones aisladas: A (diseño y usabilidad) y B (detector + axe). Nota de A: **18/40**.
Recorrido evaluado: entrar → ver el mapa → elegir sitio → sellar → ver progreso.

| # | Hallazgo | Prioridad | Estado |
|---|---|---|---|
| F1 | App de 448 px en escritorio, franjas blancas | P0 | Hecho: menú lateral, mapa a pantalla completa, panel flotante de 410 px |
| F5 | Nadie explica cómo se consigue un sello | P0 | Hecho: tarjeta de 3 pasos la primera vez y enlace «¿Cómo se sella?» |
| F2 | Hoja cortada bajo la barra y asa falsa | P1 | Hecho: margen inferior y sin asa |
| F3 | Pestañas Planes y Consejos vacías | P1 | Hecho: fuera del menú y páginas borradas |
| F4 | Barrios no visibles; colores del mapa fuera de la guía | P1 | Hecho: filtro por barrio con encuadre; mapa con colores de la guía |
| F6 | Reglas de nivel ocultas | P1 | Hecho: Mis sellos enseña qué pide cada nivel. Pendiente de Nammu: completar un barrio no sube de nivel |
| F7 | Vocabulario mezclado (colecciones/barrios) | P1 | Hecho: «Barrios» y «Retos»; cabecera «x de 4 barrios · y de 18 sellos» |
| F8 | App solo en español | P1 | Pendiente |
| F9 | La celebración no dice qué sigue | P1 | Hecho: progreso del barrio y botón «Siguiente: …» |
| F10 | Error de GPS sin salida | P1 | Hecho: distancia, «Cómo llegar», ayuda si se deniega el permiso, mención al QR |
| F11 | Errores en verde de éxito | P1 | Hecho: tokens error-texto / error-fondo con icono |
| F12-F23 | Rejilla, nombres cortos, títulos, 44 px, demo, Esc y foco, chips, «dispositivo», colores sueltos, radios, QR inválido, icono | P2-P3 | Hechos salvo F22 (página de QR inválido sin salida) |

## 2. Audit (después, commit de esta carpeta)

| # | Dimensión | Nota | Hallazgo clave |
|---|---|---|---|
| 1 | Accesibilidad | 3 | axe 0 errores en 8 páginas × 3 anchos, salvo `target-size` en pines solapados del Centro (ver excepción) |
| 2 | Rendimiento | 2 | Lighthouse móvil portada 78-81 (lantern); LCP observado 0,27 s; JS de animación pesa en la simulación |
| 3 | Theming | 3 | Solo tokens de DESIGN.md; error-texto y error-fondo añadidos y documentados |
| 4 | Responsive | 4 | Sin desbordes a 375/768/1440; zonas de 44 px |
| 5 | Integridad | 3 | Detector: solo avisos justificados (abajo) |
| **Total** | | **15/20** | **Bueno** |

**Veredicto de integridad: pasa.** El sistema sale de la guía de Figma de Nammu y se usa igual en web y app.

Avisos del detector que se quedan, con su motivo:
- `overused-font` (Lato 100 %): lo exige la guía de Nammu. DESIGN.md manda sobre la skill.
- `oversized-h1` (84 px, «104 caracteres»): el contador suma el texto oculto para lectores de pantalla; el visible son 36 caracteres. Bajado de 95 a 84 px.
- `hero-eyebrow-chip` «Ya en Ceuta»: dato real (ciudad piloto), no adorno.
- `low-contrast` en «EXPLORA LA CIUDAD»: es parte del logo de Nammu; WCAG exime los logotipos.
- axe `target-size` en pines del Centro a zoom inicial: excepción de control equivalente (WCAG 2.5.8): cada sitio está también en la lista del panel con zona de 64 px. Al filtrar por barrio el mapa se acerca y se separan.

Corregido en esta pasada: tarjeta dentro de tarjeta (portada), borde lateral (ficha), palabras sueltas (`text-wrap: pretty/balance`), y el «0,01 ms» global de movimiento reducido ahora conserva los cambios de color y opacidad.

P0: 0 · P1: 2 (rendimiento < 90, app sin inglés) · P2: 1 (QR inválido) · P3: 0.

## 3. Harden

- Mapa sin calles (estilo que no carga): aviso visible en vez de lienzo vacío. Comprobado: en el entorno de pruebas las teselas están bloqueadas y sale el aviso.
- Sellos que no cargan: aviso con «Reintentar».
- Doble pulsación al sellar: botón desactivado mientras comprueba.
- Nombres largos: el sello usa nombres cortos por sitio (`stamp-name.ts`); la lista parte en varias líneas.
- Supabase se carga bajo demanda (la portada ya no descarga ~260 KB).
- Cabeceras de seguridad en `next.config.ts` (nosniff, frame-ancestors, HSTS, Permissions-Policy con geolocalización y cámara solo propias).
- Pendiente: textos de la app en inglés; página de QR inválido con salida.

## 4. Polish

Recorrido con teclado en /mapa a 1440 px: saltar al contenido → logo → Mapa → Mis sellos → QR de prueba → filtros de barrio → Entendido → sitios de la lista. Foco visible en todos.
Sellar por QR de demo: se abre el diálogo, el foco va al título, Esc lo cierra.
Tokens fuera de la guía eliminados (confeti, barra, colecciones, manifiesto, mapa). Páginas muertas borradas.
