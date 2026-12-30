# Contenido de Ceuta: investigación (14-12-2026)

Qué hay en la app, de dónde sale cada dato y qué queda por confirmar. Los textos viven en
`src/data/ceuta.ts` (español) y `src/data/ceuta.en.ts` (inglés). Reglas: solo en positivo, sin reseñas
ni anuncios, nada de horarios, precios ni teléfonos inventados.

## Fuentes usadas
- Turespaña (spain.info): [Ceuta](https://www.spain.info/es/region/ceuta/), [cultura, mar y descanso](https://www.spain.info/es/descubrir-espana/ceuta-culture-mer-detente/), [cocina](https://www.spain.info/es/gastronomia/cocina-ceuta), [Baños árabes](https://www.spain.info/es/lugares-interes/banos-arabes-ceuta/).
- Guía Repsol: [las cuatro religiones](https://www.guiarepsol.com/es/viajar/nos-gusta/ceuta-la-ciudad-autonoma-de-las-4-religiones/) (de 2019: los datos prácticos pueden haber cambiado), [la Ceuta más musulmana](https://www.guiarepsol.com/es/viajar/nos-gusta/la-ceuta-mas-musulmana-barrios-tiendas-edificios-cafeterias-y-restaurantes/).
- [Trendencias: cinco rincones](https://www.trendencias.com/viajes/cinco-rincones-que-tienes-que-visitar-para-poder-decir-que-conoces-verdad-ceuta), [Baleària: museos](https://www.balearia.com/es/blog/ceuta-a-traves-de-sus-museos).
- El Faro de Ceuta: [volaeras y salazones](https://elfarodeceuta.es/un-tesoro-en-las-volaeras/), [pinchos morunos](https://elfarodeceuta.es/karlos-arguinano-receta-pinchos-morunas-ceuta/).
- [Wikipedia: Marinid Walls of Ceuta](https://en.wikipedia.org/wiki/Marinid_Walls_of_Ceuta), [Festivales de España: Romería de San Antonio](https://www.festivalesdeespana.com/festival/romer-ia-de-san-antonio-de-ceuta-ceuta), [El Debate: Virgen de África 2026](https://www.eldebate.com/religion/20260804/gobierno-ceuta-confirma-mantiene-hoy-manana-actos-honor-nuestra-senora-africa_446628.html).

## Fotos
Todas de Wikimedia Commons con licencia CC BY, CC BY-SA o «Attribution». Autor, licencia y enlace al
original van en cada sitio (`photo`) y en `public/img/CREDITOS.md`. La ficha enseña el crédito bajo la foto.
CC BY-SA obliga a compartir las versiones recortadas con la misma licencia: ya lo dice CREDITOS.md.
Pexels y Pixabay no dejan descargar desde aquí (403); Commons sí, con límite de peticiones.

## Coordenadas
De las categorías de Commons (datos de Wikidata), no de la posición de la cámara de cada foto.
Por comprobar sobre el terreno: El Chorrillo (redondeada), Benzú (centro de la barriada, radio 150 m).

## Qué se ha añadido
| Tipo | Sitios |
|---|---|
| Monumentos y museos (nuevos) | Basílica Tardorromana, Plaza de la Constitución («El Puente», Hércules y Mercado Central), Casa de los Dragones, Baños Árabes, Sinagoga Bet El, Templo Hindú, Mezquita Muley El Mehdi, Murallas Meriníes |
| Naturaleza y vistas (nuevos) | Playa del Sarchal, Benzú y la Mujer Muerta |
| Costumbres (nuevas) | Pinchitos morunos, batido de aguacate, salazones, trenzas de Agustina |
| Eventos anuales | Romería de San Antonio (13 de junio), Fiestas de la Virgen de África (4 y 5 de agosto) |
| Colección nueva | «Las cuatro culturas»: catedral, sinagoga, templo hindú y mezquita |

Los 20 sitios que ya había tienen ahora foto, texto ampliado donde hay fuente, «cómo llegar» y fuentes.
Sin foto: trenzas de Agustina (no hay ninguna libre en Commons).

## Categorías, rutas y gustos
- 6 categorías visibles (`src/lib/categories.ts`): Monumentos (monumento + plaza), Museos, Playas,
  Vistas y naturaleza, Sabores y Eventos. Filtro en el mapa e icono en cada pin.
- Rutas guiadas por categoría: «Ruta de los museos» y «Ruta de las playas» (orden puesto a mano).
- «¿Qué te gusta?»: la persona marca categorías; se guardan solo en su dispositivo y suben esos sitios en
  la lista. Deducir gustos de lo que visita sería perfilado: necesita consentimiento aparte (RGPD).

## «Cómo llegar»
Tiempos andando calculados en línea recta más un 25 %, a paso tranquilo, desde la Plaza de África o la
Estación Marítima. Para el Monte Hacho, Benzú, Calamocarro y el mirador de Isabel II se dice «mejor en
coche o taxi»: no se nombran líneas de autobús porque no se han podido confirmar.

## Pendiente de confirmar con gente de Ceuta
- Consejos firmados «Equipo Mapin»: son borradores.
- Qué playa va mejor con levante o con poniente (`bestWithWind`).
- Horarios de Baños Árabes, Basílica y Desnarigado (no se ponen en la app hasta tenerlos de la Ciudad).
- Fechas de 2027 de las fiestas: se han puesto las de siempre (13 de junio; 4 y 5 de agosto).
- Ideas para más adelante: Museo de la Legión, Mercado Central como
  sitio propio, Diwali y Janucá como eventos, kayak por el foso.

## Rutas temáticas (16-12-2026)

- **Ruta de la historia**: sitios ya documentados arriba, ordenados para ir andando del oeste al este.
- **Ruta de las leyendas**: Hércules separando los continentes (Turespaña, Ceuta cultura y mar); Atlas y las columnas Calpe y Abyla ([El Faro de Ceuta, 2023](https://elfarodeceuta.es/leyendas-miticas-arabes-ceuta/)); Calipso convertida en piedra en la Mujer Muerta ([El Faro de Ceuta, 2019](https://elfarodeceuta.es/bucear-isla-ogigia)); el pirata Desnarigado y los dragones perdidos durante la Segunda República (fuentes en sus fichas).
- **Fantasmas**: no he encontrado historias de fantasmas de Ceuta en fuentes fiables. Hay un free tour de «misterios y leyendas» (Civitatis) que pasa por la Casa de los Dragones, un antiguo templo masón y un hospital abandonado, pero no cuenta las historias. Pendiente: recogerlas de gente de Ceuta.
- **Vuelta al Hacho** (deporte): «darle la vuelta al Hacho» es costumbre local ([El Faro de Ceuta, 2022](https://elfarodeceuta.es/darle-vuelta-monte-hacho/)). Paradas = sitios del catálogo; la distancia la calcula la app (línea recta + 30 %). Pendiente: senderos de García Aldave con track GPS de una fuente oficial.

## Contraste con la web de patrimonio de la Ciudad (28-12-2026)

La [web de patrimonio](https://web.ceuta.es/patrimoniocultural/) sirve para comprobar datos. Su aviso legal no deja copiar ni
adaptar los textos: aquí todo está escrito de nuevo. Es antigua (última noticia de 2014), así que lo que cambia se mira en prensa.

**Corregido**
- **Dragones**: la Ciudad dice que se quitaron en la Segunda República. Wikipedia dice 1925, citando una web local. Manda la Ciudad.
- **Hércules del puerto**: estaba en el muelle de La Puntilla (bocana), no en el de Poniente, y desde el 26-11-2025 está en la plaza de la
  Estación Marítima ([El Faro](https://elfarodeceuta.es/hercules-bocana-esta-nueva-casa-estacion-maritima/)). La web de la Ciudad es
  anterior al traslado. Se quita el año 2007: la Ciudad data las dos esculturas en 2005.
- **Baños Árabes**: la caldera y la leñera se excavaron, pero no se ven.
- **Desnarigado**: el castillo actual es de 1863 o 1864; el del siglo XVII es el fuerte anterior.

**Añadido**: Puerta Califal, Iglesia de San Francisco, Fuerte de San Amaro, antigua estación del tren, Torre de Isabel II y Mezquita Sidi Embarek.

**Por comprobar sobre el terreno**
- Punto exacto de la Puerta Califal: puesto a ojo entre la Plaza de África y el foso (radio de 100 m).
- Fuerte de San Amaro: si las obras de restauración han empezado y si la avenida se puede pisar. El Faro sitúa su origen a finales del siglo XVII; la Ciudad, en el XVIII.
- Torre de Isabel II: no hay una fuente clara de si se puede entrar. La ficha solo habla del exterior.
- Puerta Califal: no hay ninguna foto libre en Commons. Hace falta una propia.
