---
name: Mapin · Guía de estilo de Figma
description: Sistema visual de Mapin a partir de la guía de estilo de Nammu en Figma, con movimiento de React Bits.
colors:
  marca: "#00ac8d"
  marca-boton: "#00866e"
  marca-hover: "#006f5a"
  marca-texto: "#007a64"
  noche: "#293241"
  menta: "#e1f9f4"
  gris: "#555555"
  gris-claro: "#ececec"
  exito: "#33b469"
  aviso: "#ebbc2e"
  info: "#2f80ed"
  error: "#ed3a3a"
  error-texto: "#b3261e"  # error de la guía oscurecido para texto (AA sobre blanco y sobre error-fondo)
  error-fondo: "#fdecec"  # fondo suave de mensajes de error
typography:
  display:
    fontFamily: "Lato, system-ui, sans-serif"
    fontSize: "4rem"
    fontWeight: 900
    lineHeight: 1.02
  heading:
    fontFamily: "Lato, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 900
    lineHeight: 1.05
  body:
    fontFamily: "Lato, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  button:
    fontFamily: "Lato, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
rounded:
  button: "6px"
  card: "18px"
  panel: "28px"
spacing:
  gutter: "20px"
  section: "80px"
  section-wide: "112px"
components:
  button-primary:
    backgroundColor: "{colors.marca-boton}"
    textColor: "#ffffff"
    rounded: "{rounded.button}"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.marca-hover}"
  button-outline:
    backgroundColor: "#ffffff"
    textColor: "{colors.marca-texto}"
    rounded: "{rounded.button}"
  button-disabled:
    backgroundColor: "{colors.gris-claro}"
    textColor: "{colors.gris}"
---

# Mapin: guía de estilo

Fuente de verdad: la página "Guía de estilo" del Figma de Nammu (archivo Landing Page) y su landing. Esa guía es el mínimo; las skills (Impeccable, Taste, Emil) y React Bits añaden movimiento encima, nunca la sustituyen.

## Overview

Mapin es una app alegre y limpia para explorar la ciudad: fondo blanco y menta, verde Mapin, azul noche para las bandas oscuras, ilustraciones de Storyset en verde y fotos reales de los sitios. La portada sigue la estructura de la landing de Figma: portada con ilustración, "Sitios populares" en banda oscura, "Sobre nosotros", bloque oscuro final y pie oscuro.

## Colors

- **Verde Mapin `#00AC8D`** (Primary de la guía): logo, iconos, rellenos grandes, sellos, botones sobre fondo oscuro.
- **Texto verde `#007A64`**: el verde de la guía no llega a 4,5:1 sobre blanco, así que los titulares verdes usan este tono más hondo.
- **Botón `#00866E` → hover `#006F5A`**: el mismo patrón de la guía (hover más oscuro) con texto blanco legible.
- **Azul noche `#293241`** (Secondary): textos principales, bandas oscuras, pie.
- Fondos de la guía: blanco, menta `#E1F9F4`, gris `#ECECEC`. Grises de texto `#555555`. Estados: éxito, aviso, info y error de la guía.

## Typography

Lato en toda la interfaz (guía: Black, Bold, Regular). Titulares en Black con tracking ligeramente negativo; cuerpo en Regular 17 px; botones en Bold 16 px.

**Notas a mano (Caveat Bold, token `font-nota`).** Única excepción a «solo Lato», para el aire de los mapas USE-IT. Reglas:
- Solo en anotaciones decorativas (`aria-hidden`): notas pegadas en fotos, la nota con flecha de la portada. Nunca en botones, titulares, formularios ni en la app.
- Frases cortas (máx. ~6 palabras), siempre ladeadas (±3–6°), en amarillo aviso #EBBC2E o verde texto #007A64.
- Lo que digan no puede ser información imprescindible: si importa, también está en texto normal.
- Sin precarga (no cuenta para la primera pintura).

## Layout

Móvil primero a 375 px, contenedor de 72 rem. Portada a dos columnas en escritorio (texto a la izquierda, ilustración a la derecha) y apilada en móvil.

## Elevation & Depth

Sombras suaves en tono azul noche bajo tarjetas flotantes (chapas de la portada, tarjetas de sitios, tarjetas de nivel). Las tarjetas de sitios se inclinan en 3D.

## Shapes

Botones de 6 px (guía). Tarjetas de 18 px, paneles de 28 px. Sellos redondos.

## Components

- **Botones**: lleno, contorno, hover, deshabilitado, con icono (guía de Figma).
- **Logo**: "logo HOR" de la guía (pin + MAP!N + EXPLORA LA CIUDAD), en versión clara para el pie.
- **Sello** (`Stamp`): aro doble y texto circular; en verde o en el color de la tarjeta.

## Motion (React Bits, MIT + Commons Clause, copiados en `src/components/bits`)

- Portada: `Waves` (curvas de nivel que responden al cursor), `BlurText`, `RotatingText`, `CountUp`, `Magnet`, ilustración flotando y chapas que entran con muelle.
- Sitios populares: `ScrollVelocity` (cinta de nombres) y `TiltedCard` (3D con reflejo).
- Sobre nosotros: entradas al hacer scroll y parallax de la ilustración.
- Niveles: `ScrollStack` (tarjetas que se apilan).
- Todo respeta `prefers-reduced-motion`: sin desplazamientos, solo contenido quieto.

## Do's and Don'ts

- Do: partir siempre de la guía de Figma; verde para acción, azul noche para estructura.
- Don't: estrellas ni valoraciones (Mapin no puntúa sitios), testimonios inventados, colores fuera de la guía.
