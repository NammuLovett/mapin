/** Nombres cortos a mano cuando la regla general choca o no cabe en el sello. */
const OVERRIDES: Record<string, string> = {
  "santuario-de-africa": "Santuario",
  "plaza-de-africa": "Pl. de África",
  "parque-maritimo": "Parque Marítimo",
  "te-moruno": "Té moruno",
  campero: "Campero",
  "museo-del-revellin": "Revellín",
  "fortaleza-del-hacho": "Monte Hacho",
  "murallas-reales": "Murallas",
  catedral: "Catedral",
  "estacion-maritima": "Estación",
  "castillo-del-desnarigado": "Desnarigado",
  "faro-de-punta-almina": "Faro",
  "playa-la-ribera": "La Ribera",
  "playa-el-chorrillo": "Chorrillo",
  "mirador-de-isabel-ii": "Isabel II",
  "torre-de-isabel-ii": "La Torre",
  "puerta-califal": "Puerta Califal",
  "fuerte-de-san-amaro": "San Amaro",
  "antigua-estacion-del-tren": "Antiguo tren",
  "mezquita-sidi-embarek": "Sidi Embarek",
};

/** Deja el nombre en lo esencial para que quepa en el sello ("Fortaleza del Monte Hacho" → "Monte Hacho"). */
export function shortName(name: string, slug?: string) {
  if (slug && OVERRIDES[slug]) return OVERRIDES[slug];
  const s = name
    .replace(/^(Tómate|Cómete|Prueba)\s+(un|una|el|la)\s+/i, "")
    .replace(
      /^(Plaza|Parque|Mirador|Museo|Iglesia|Playa|Fortaleza|Baños|Santuario|Catedral|Ermita|Castillo|Faro|Estación)\s+((de|del)\s+((la|los|las|el)\s+)?)?/i,
      "",
    )
    .trim();
  const out = !s ? name : s.length > 14 ? s.split(/\s+/).at(-1)! : s;
  return out.charAt(0).toUpperCase() + out.slice(1);
}
