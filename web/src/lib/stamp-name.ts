/** Deja el nombre en lo esencial para que quepa en el sello ("Fortaleza del Monte Hacho" → "Monte Hacho"). */
export function shortName(name: string) {
  const s = name
    .replace(/^(Tómate|Cómete|Prueba)\s+(un|una|el|la)\s+/i, "")
    .replace(
      /^(Plaza|Parque|Mirador|Museo|Iglesia|Playa|Fortaleza|Baños|Santuario|Catedral|Ermita|Castillo|Faro|Estación)\s+((de|del)\s+((la|los|las|el)\s+)?)?/i,
      "",
    )
    .trim();
  if (!s) return name;
  return s.length > 16 ? s.split(/\s+/).at(-1)! : s;
}
