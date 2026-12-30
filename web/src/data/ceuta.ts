import type { Catalog, Photo, Place, Source } from "@/lib/types";
import { eventosCeuta, navidad2026 } from "./ceuta-eventos";

/**
 * Catálogo de Ceuta para la demo y para generar supabase/seed.sql.
 *
 * Coordenadas: categorías de Wikimedia Commons (datos de Wikidata), consultadas el 14-12-2026.
 * Las de los sitios añadidos el 28-12-2026 salen de la web de patrimonio de la Ciudad; la de la Puerta Califal está puesta a ojo.
 * La de El Chorrillo viene redondeada y la de Benzú es el centro de la barriada: comprobar sobre el terreno.
 * Textos: cada dato sale de las fuentes de `sources` (investigación completa en docs/contenido-ceuta.md).
 * Los consejos firmados por «Equipo Mapin» son borradores: revisarlos con gente de Ceuta antes del piloto.
 * «Cómo llegar»: tiempos andando calculados en línea recta + 25 %, a paso tranquilo. Son aproximados.
 * Fotos: Wikimedia Commons, recortadas y reducidas. Autor y licencia en `photo` y en public/img/CREDITOS.md.
 */

const LICENSES: Record<string, string> = {
  "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/",
  "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0/",
  "CC BY-SA 2.0": "https://creativecommons.org/licenses/by-sa/2.0/",
  "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
  Atribución: "https://commons.wikimedia.org/wiki/Template:Attribution",
};

/** Foto de Wikimedia Commons: `file` es el nombre del archivo original en Commons. */
const commons = (src: string, file: string, author: string, license: string, alt: string): Photo => ({
  src,
  alt,
  author,
  license,
  licenseUrl: LICENSES[license],
  sourceUrl: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replaceAll(" ", "_"))}`,
});

/** Fuentes citadas en los textos. */
const SRC = {
  spainCeuta: { label: "Turespaña: Ceuta", url: "https://www.spain.info/es/region/ceuta/" },
  spainCultura: { label: "Turespaña: Ceuta, cultura, mar y descanso", url: "https://www.spain.info/es/descubrir-espana/ceuta-culture-mer-detente/" },
  spainCocina: { label: "Turespaña: cocina de Ceuta", url: "https://www.spain.info/es/gastronomia/cocina-ceuta" },
  spainBanos: { label: "Turespaña: Baños árabes", url: "https://www.spain.info/es/lugares-interes/banos-arabes-ceuta/" },
  repsolReligiones: { label: "Guía Repsol: Ceuta, la ciudad de las cuatro religiones (2019)", url: "https://www.guiarepsol.com/es/viajar/nos-gusta/ceuta-la-ciudad-autonoma-de-las-4-religiones/" },
  repsolMusulmana: { label: "Guía Repsol: la Ceuta más musulmana", url: "https://www.guiarepsol.com/es/viajar/nos-gusta/la-ceuta-mas-musulmana-barrios-tiendas-edificios-cafeterias-y-restaurantes/" },
  trendencias: { label: "Trendencias: cinco rincones de Ceuta", url: "https://www.trendencias.com/viajes/cinco-rincones-que-tienes-que-visitar-para-poder-decir-que-conoces-verdad-ceuta" },
  balearia: { label: "Baleària: Ceuta a través de sus museos", url: "https://www.balearia.com/es/blog/ceuta-a-traves-de-sus-museos" },
  wikiMerinies: { label: "Wikipedia: Marinid Walls of Ceuta", url: "https://en.wikipedia.org/wiki/Marinid_Walls_of_Ceuta" },
  faroVolaeras: { label: "El Faro de Ceuta: Un tesoro en las volaeras", url: "https://elfarodeceuta.es/un-tesoro-en-las-volaeras/" },
  faroPinchos: { label: "El Faro de Ceuta: los pinchos morunos de Arguiñano", url: "https://elfarodeceuta.es/karlos-arguinano-receta-pinchos-morunas-ceuta/" },
  romeria: { label: "Festivales de España: Romería de San Antonio", url: "https://www.festivalesdeespana.com/festival/romer-ia-de-san-antonio-de-ceuta-ceuta" },
  wikiMurallas: { label: "Wikipedia: Royal Walls of Ceuta", url: "https://en.wikipedia.org/wiki/Royal_Walls_of_Ceuta" },
  wikiHacho: { label: "Wikipedia: Monte Hacho", url: "https://en.wikipedia.org/wiki/Monte_Hacho" },
  wikiCatedral: { label: "Wikipedia: Ceuta Cathedral", url: "https://en.wikipedia.org/wiki/Ceuta_Cathedral" },
  wikiCeuta: { label: "Wikipedia: Ceuta", url: "https://en.wikipedia.org/wiki/Ceuta" },
  wikiMusa: { label: "Wikipedia: Jebel Musa", url: "https://en.wikipedia.org/wiki/Jebel_Musa_(Morocco)" },
  wikiParque: { label: "Wikipedia: Parque Marítimo del Mediterráneo", url: "https://en.wikipedia.org/wiki/Parque_Mar%C3%ADtimo_del_Mediterr%C3%A1neo" },
  wikiDragones: { label: "Wikipedia: Casa de los Dragones", url: "https://en.wikipedia.org/wiki/Casa_de_los_Dragones" },
  wikiFaro: { label: "Wikipedia: Punta Almina Lighthouse", url: "https://en.wikipedia.org/wiki/Punta_Almina_Lighthouse" },
  wikiErmita: { label: "Wikipedia: Ermita de San Antonio", url: "https://en.wikipedia.org/wiki/Ermita_de_San_Antonio" },
  spainBasilica: { label: "Turespaña: Museo de la Basílica Tardorromana", url: "https://www.spain.info/es/lugares-interes/museo-basilica-tardorromana/" },
  spainParque: { label: "Turespaña: Parque Marítimo del Mediterráneo", url: "https://www.spain.info/es/lugares-interes/parque-maritimo-mediterraneo/" },
  spainCaidos: { label: "Turespaña: Monumento a los Caídos en la Guerra de África", url: "https://www.spain.info/es/lugares-interes/monumento-caidos-guerra-africa/" },
  faroDesnarigado: { label: "El Faro de Ceuta: el pirata Desnarigado", url: "https://elfarodeceuta.es/el-pirata-desnarigado-historia-amurallada" },
  debateVirgen: { label: "El Debate: la Virgen de África, patrona desde 1418", url: "https://www.eldebate.com/religion/20260805/virgen-africa-acogen-hoy-ceuties-procesion-madre-patrona-ceuta-desde-1418_446301.html" },
  patrona: { label: "El Debate: actos en honor a la Virgen de África (2026)", url: "https://www.eldebate.com/religion/20260804/gobierno-ceuta-confirma-mantiene-hoy-manana-actos-honor-nuestra-senora-africa_446628.html" },
  wikiMuseo: { label: "Wikipedia: Museum of Ceuta", url: "https://en.wikipedia.org/wiki/Museum_of_Ceuta" },
  lpMirador: { label: "Lonely Planet: Mirador de Isabel II", url: "https://www.lonelyplanet.com/points-of-interest/mirador-de-isabel-ii/1622003" },
  baleariaPlayas: { label: "Baleària: Ceuta, playas entre dos mares", url: "https://www.balearia.com/es/blog/ceuta-playas-entre-dos-mares" },
  faroBandera: { label: "El Faro de Ceuta: El Chorrillo y La Ribera renuevan la bandera azul (2017)", url: "https://elfarodeceuta.es/chorrillo-la-ribera-renuevan-bandera-azul-once-anos-seguidos/" },
  wikiCalamocarro: { label: "Wikipedia: Playa Calamocarro", url: "https://en.wikipedia.org/wiki/Playa_Calamocarro" },
  faroBaharat: { label: "El Faro de Ceuta: Baharat, negocios con corazón (2021)", url: "https://elfarodeceuta.es/negocios-corazon-ceuta-baharat/" },
  puebloBaharat: { label: "El Pueblo de Ceuta: Baharat, una experiencia a granel (2021)", url: "https://www.elpueblodeceuta.es/art/55207/baharat-una-experiencia-a-granel-para-los-cinco-sentidos" },
  buscaBaharat: { label: "BuscaCeuta: Baharat", url: "https://www.buscaceuta.net/baharat" },
  faroCampero: { label: "El Faro de Ceuta: los corazones de pollo del campero (2025)", url: "https://elfarodeceuta.es/viscera-bocadillo-triunfa-corazones-pollo-campero/" },
  faroLeyendas: { label: "El Faro de Ceuta: leyendas míticas y árabes de Ceuta (2023)", url: "https://elfarodeceuta.es/leyendas-miticas-arabes-ceuta/" },
  faroOgigia: { label: "El Faro de Ceuta: Bucear en la isla de Ogigia (2019)", url: "https://elfarodeceuta.es/bucear-isla-ogigia" },
  patDragones: { label: "Patrimonio Cultural de Ceuta: Casa de los Dragones", url: "https://web.ceuta.es/patrimoniocultural/edificios/controlador?cmd=get-ficha&id=48" },
  patBanos: { label: "Patrimonio Cultural de Ceuta: Baños Árabes", url: "https://web.ceuta.es/patrimoniocultural/bienes/controlador?cmd=get-ficha&tabla=MONUMENTO&id=542&notoken=1" },
  patDesnarigado: { label: "Patrimonio Cultural de Ceuta: Castillo del Desnarigado", url: "https://web.ceuta.es/patrimoniocultural/bienes/controlador?cmd=get-ficha&tabla=MONUMENTO&id=529&notoken=1" },
  patAmaro: { label: "Patrimonio Cultural de Ceuta: Fuerte de San Amaro", url: "https://web.ceuta.es/patrimoniocultural/bienes/controlador?cmd=get-ficha&tabla=MONUMENTO&id=517&notoken=1" },
  patTorre: { label: "Patrimonio Cultural de Ceuta: Torre de Isabel II", url: "https://web.ceuta.es/patrimoniocultural/bienes/controlador?cmd=get-ficha&tabla=MONUMENTO&id=492&notoken=1" },
  patEstacion: { label: "Patrimonio Cultural de Ceuta: antigua estación del ferrocarril", url: "https://web.ceuta.es/patrimoniocultural/edificios/controlador?cmd=get-ficha&id=88" },
  patFrancisco: { label: "Patrimonio Cultural de Ceuta: iglesia de San Francisco", url: "https://web.ceuta.es/patrimoniocultural/edificios/controlador?cmd=get-ficha&id=65" },
  patEmbarek: { label: "Patrimonio Cultural de Ceuta: mezquita Sidi Embarek", url: "https://web.ceuta.es/patrimoniocultural/edificios/controlador?cmd=get-ficha&id=67" },
  faroHercules: { label: "El Faro de Ceuta: el Hércules de la bocana, en la Estación Marítima (2025)", url: "https://elfarodeceuta.es/hercules-bocana-esta-nueva-casa-estacion-maritima/" },
  faroHerculesPuntilla: { label: "El Faro de Ceuta: el Hércules del muelle de La Puntilla (2022)", url: "https://elfarodeceuta.es/empieza-estudio-traslado-estatua-hercules-puerto-deportivo/" },
  turisticaCalifal: { label: "Guía turística de Ceuta: Puerta Califal", url: "https://ceutaturistica.com/puertacalifal/puertacalifal.html" },
  turismoCalifal: { label: "Turismo de Ceuta: visita a la Puerta Califal", url: "https://turismodeceuta.com/actividades/visita-puerta-califal-4/" },
  faroAmaro: { label: "El Faro de Ceuta: luz verde a la rehabilitación de San Amaro (2026)", url: "https://elfarodeceuta.es/luz-verde-rehabilitacion-castillo-san-amaro-inversion/" },
  tvAmaro: { label: "Ceuta TV: así será la rehabilitación de San Amaro (2026)", url: "https://www.ceutatv.com/articulo/politica/asi-sera-rehabilitacion-castillo-san-amaro-fortin-abandonado-espacio-cultural/20260330080107238505.html" },
  fuertes: { label: "Patrimonio Cultural Ceuta: fuertes neomedievales", url: "https://www.patrimonioculturalceuta.es/fuertes-neomedievales" },
  wikiTorre: { label: "Wikipedia: Torre de Isabel II", url: "https://es.wikipedia.org/wiki/Torre_de_Isabel_II" },
  faroFrancisco: { label: "El Faro de Ceuta: la iglesia de San Francisco (2011)", url: "https://elfarodeceuta.es/la-iglesia-de-san-francisco/" },
  faroFranciscoAbre: { label: "El Faro de Ceuta: San Francisco reabre (2014)", url: "https://elfarodeceuta.es/vive-ceuta/san-francisco-abraza-de-nuevo-a-los-fieles/" },
  faroEstacion: { label: "El Faro de Ceuta: el centro cultural de la estación (2022)", url: "https://elfarodeceuta.es/inauguracion-centro-cultural-estacion-ferrocarril/" },
} satisfies Record<string, Source>;

const place = (p: Partial<Place> & Pick<Place, "slug" | "name" | "summary">): Place => ({
  kind: "fixed",
  status: "published",
  neighborhood: null,
  categories: [],
  location: null,
  description: "",
  tip: null,
  indoor: false,
  bestWithWind: null,
  checkInRadius: 80,
  startsAt: null,
  endsAt: null,
  venue: null,
  hours: null,
  series: null,
  photo: null,
  howTo: null,
  more: null,
  sources: [],
  shop: null,
  ...p,
});

const equipo = (text: string) => ({ text, author: "Equipo Mapin" });

const places: Place[] = [
  // Centro
  place({
    slug: "murallas-reales",
    name: "Murallas Reales",
    neighborhood: "centro",
    categories: ["monumento", "vistas"],
    location: { lat: 35.88861, lng: -5.31889 },
    summary: "Fortaleza con foso navegable que cruza la ciudad de mar a mar.",
    description:
      "Árabes, portugueses y españoles la fueron levantando durante siglos. El foso de San Felipe une las dos bahías y se puede recorrer en kayak. Dentro hay una muestra permanente del pintor Mariano Bertuchi y en verano, conciertos al aire libre.",
    tip: equipo("Ve al atardecer y míralo desde el puente. Luego, un té moruno en el centro."),
    howTo: "A 3 minutos andando de la Plaza de África y a 10 de la Estación Marítima.",
    photo: commons("/img/murallas-reales.webp", "Ceuta Murallas reales01.jpg", "DMY", "Atribución", "El foso de las Murallas Reales con el agua entre los muros de piedra"),
    more: `Lo más antiguo del conjunto es del año 962, aunque aquí ya hubo defensas desde al menos el siglo V. Los portugueses, que tomaron Ceuta en 1415, empezaron las murallas que ves hoy hacia 1540.

En los extremos hay dos grandes baluartes: el de la Coraza y el de la Bandera. El foso se llena con agua del mar, y por eso se puede navegar. Las murallas aguantaron el largo asedio que empezó en 1694 y no se levantó hasta 1720.

Son Bien de Interés Cultural desde 1985 y en 2007 fueron candidatas a los 12 Tesoros de España.`,
    sources: [SRC.spainCeuta, SRC.spainCultura, SRC.balearia, SRC.wikiMurallas],
  }),
  place({
    slug: "plaza-de-africa",
    name: "Plaza de África",
    neighborhood: "centro",
    categories: ["plaza"],
    location: { lat: 35.88845, lng: -5.31668 },
    summary: "La plaza grande de Ceuta, entre la catedral y el santuario.",
    description:
      "Alrededor tienes la catedral, el santuario de la patrona, el Palacio de la Asamblea (el ayuntamiento) y la Comandancia Militar. En el centro, el monumento a los Caídos.",
    howTo: "Es el centro de todo. A 11 minutos andando de la Estación Marítima.",
    photo: commons("/img/lugares/plaza-de-africa.webp", "Plaza de África - Ceuta 001.jpg", "Américo Toledano", "CC BY-SA 4.0", "Farola y jardines de la Plaza de África con edificios al fondo"),
    more: `El monolito del centro recuerda a los soldados españoles muertos en la Guerra de África (1859-1860). Es de piedra, de estilo neogótico, mide 13 metros y se inauguró el 4 de mayo de 1895. Debajo hay una cripta con restos de algunos de aquellos soldados, pero no se visita.`,
    sources: [SRC.trendencias, SRC.spainCaidos],
  }),
  place({
    slug: "santuario-de-africa",
    name: "Santuario de Nuestra Señora de África",
    neighborhood: "centro",
    categories: ["monumento"],
    location: { lat: 35.88884, lng: -5.3166 },
    summary: "El santuario de la patrona de Ceuta, la Virgen de África.",
    description:
      "Templo barroco de tres naves en la Plaza de África. La Virgen de África es la patrona de la ciudad y la visitan también vecinos de otras religiones. Su gran día es el 5 de agosto.",
    indoor: true,
    howTo: "En la Plaza de África, a 11 minutos andando de la Estación Marítima.",
    photo: commons(
      "/img/lugares/santuario-de-africa.webp",
      "Iglesia de Nuestra Señora de África, Ceuta, España, 2015-12-10, DD 05.JPG",
      "Diego Delso, delso.photo",
      "CC BY-SA 4.0",
      "Fachada amarilla y blanca del santuario de Nuestra Señora de África",
    ),
    more: `La imagen de la Virgen llegó a Ceuta en 1418. La mandó el infante Enrique el Navegante, de Portugal, con una carta: «Os envío una imagen de la Virgen María, asaz devota mía».

En 1425 se levantó una pequeña ermita para guardarla. El santuario actual salió de las reformas de mediados del siglo XVIII. La tradición le da los títulos de «Alcaldesa perpetua» y «Gobernadora» de la ciudad.`,
    sources: [SRC.spainCeuta, SRC.repsolReligiones, SRC.patrona, SRC.debateVirgen],
  }),
  place({
    slug: "catedral",
    name: "Catedral de la Asunción",
    neighborhood: "centro",
    categories: ["monumento"],
    location: { lat: 35.88778, lng: -5.31667 },
    summary: "Catedral levantada sobre la antigua mezquita mayor.",
    description:
      "Las obras empezaron en 1686 y tardó unos 40 años en consagrarse. Está dedicada a la Asunción y en ella se venera a San Daniel, patrón de la ciudad.",
    indoor: true,
    howTo: "En la Plaza de África, junto al santuario.",
    photo: commons("/img/lugares/catedral.webp", "Catedral la Asunción de Ceuta,España..jpg", "Enrique López-Tamayo Biosca", "CC BY 2.0", "Fachada de la Catedral de la Asunción"),
    more: `Antes que la catedral hubo aquí una iglesia de época romana oriental y después la Mezquita Mayor, que se amplió varias veces. Tras la conquista portuguesa de 1415 la mezquita pasó a ser iglesia. A finales del siglo XVII estaba en ruina y se decidió levantar una nueva.

La diseñó Juan de Ochoa y mezcla barroco, neoclásico y renacimiento. Dentro hay un retablo barroco, frescos de Miguel Bernardini y una Virgen del siglo XV traída de Portugal. Al lado está el museo de la catedral.`,
    sources: [SRC.spainCeuta, SRC.repsolReligiones, SRC.trendencias, SRC.wikiCatedral],
  }),
  place({
    slug: "museo-del-revellin",
    name: "Museo del Revellín",
    neighborhood: "centro",
    categories: ["museo"],
    location: { lat: 35.8876, lng: -5.31114 },
    summary: "Exposiciones temporales todo el año en pleno Paseo del Revellín. Plan perfecto si llueve.",
    description: "Es la sede del Museo de Ceuta. Al salir estás en la calle de las tapas y las tiendas.",
    indoor: true,
    howTo: "En el Paseo del Revellín, a 8 minutos andando de la Plaza de África.",
    photo: commons("/img/lugares/museo-del-revellin.webp", "Museo del Revellín.jpg", "Marek", "CC BY 3.0", "Edificio blanco del museo con arcos en la fachada"),
    more: `El edificio es de 1900 y fue un pabellón militar del cuartel del Revellín. Se reformó en 1989, el mismo año en que lo declararon Bien de Interés Cultural. El museo se mudó aquí en 1994, cuando se le quedó pequeña su sede anterior.

El Museo de Ceuta abrió el 13 de octubre de 1971 como Sala Municipal de Arqueología. Hoy aquí hay exposiciones temporales. La colección permanente, de la prehistoria a la Edad Media, está en la Basílica Tardorromana.`,
    sources: [SRC.balearia, SRC.spainCultura, SRC.wikiMuseo],
  }),
  place({
    slug: "basilica-tardorromana",
    name: "Basílica Tardorromana",
    neighborhood: "centro",
    categories: ["museo", "monumento"],
    location: { lat: 35.887816, lng: -5.314207 },
    summary: "Un museo bajo tierra con los restos de una basílica de hace más de 1.500 años.",
    description:
      "La basílica es de finales del siglo IV o principios del V. Además verás una antigua necrópolis y una zona donde se hacían salazones de pescado, y un repaso a la historia de la ciudad.",
    indoor: true,
    howTo: "A 4 minutos andando de la Plaza de África, hacia el Revellín.",
    photo: commons("/img/lugares/basilica-tardorromana.webp", "Restos de la Basílica Tardorromana de Ceuta.jpg", "Marek", "CC BY 3.0", "Restos de muros y tumbas de la basílica bajo una cubierta"),
    more: `La basílica tenía una sola sala rectangular y dos naves a los lados. El museo recorre la historia de Ceuta desde la prehistoria hasta la época islámica.

Una sala explica las factorías de salazón, el primer negocio de la zona en tiempos de Roma. Otra, la de la necrópolis, enseña un sarcófago romano y varias tumbas.`,
    sources: [SRC.balearia, SRC.spainCultura, SRC.spainBasilica],
  }),
  place({
    slug: "plaza-de-la-constitucion",
    name: "Plaza de la Constitución",
    neighborhood: "centro",
    categories: ["plaza"],
    location: { lat: 35.88833, lng: -5.312913 },
    summary: "La llaman «El Puente». Aquí están un Hércules gigante, el edificio Trujillo y el Mercado Central.",
    description:
      "El apodo viene del antiguo Puente de la Almina, que cruzaba el Foso Seco. El Hércules, de bronce, es de Ginés Serrán y mide unos 7 metros. Su gemelo está en la plaza de la Estación Marítima.",
    tip: equipo("Pásate por el Mercado Central, al lado: los puestos de especias huelen a Ceuta."),
    howTo: "A 6 minutos andando de la Plaza de África, siguiendo hacia el Revellín.",
    photo: commons("/img/lugares/plaza-de-la-constitucion.webp", "Estatuas de la plaza de la Constitución, Ceuta.jpg", "carlos corzo", "CC BY-SA 3.0", "Estatuas blancas en un paseo con palmeras de la Plaza de la Constitución"),
    sources: [SRC.trendencias, SRC.spainCultura, SRC.repsolMusulmana, SRC.faroHercules],
  }),
  place({
    slug: "casa-de-los-dragones",
    name: "Casa de los Dragones",
    neighborhood: "centro",
    categories: ["monumento"],
    location: { lat: 35.8875, lng: -5.308889 },
    summary: "Dragones en lo alto del tejado vigilando la Plaza de los Reyes.",
    description: "Edificio diseñado por José María Cortina Pérez. Los dragones de la cubierta le dan el nombre.",
    tip: equipo("Mírala desde el otro lado de la plaza para que salgan los dragones enteros en la foto."),
    howTo: "En la Plaza de los Reyes, a 12 minutos andando de la Plaza de África.",
    photo: commons("/img/lugares/casa-de-los-dragones.webp", "Casa de los Dragones, Ceuta.jpg", "Mario Sánchez Bueno", "CC BY-SA 2.0", "Edificio con dragones negros en las esquinas del tejado"),
    more: `Se empezó en 1897 y se terminó en 1905. Su arquitecto, el valenciano José María Cortina Pérez, la hizo de estilo ecléctico.

Los dragones originales se quitaron durante la Segunda República y se perdieron. Los cuatro que ves ahora se colocaron en noviembre de 2006 y los diseñó Antonio Romero Vallejo.`,
    sources: [SRC.trendencias, SRC.spainCeuta, SRC.wikiDragones, SRC.patDragones],
  }),
  place({
    slug: "banos-arabes",
    name: "Baños Árabes",
    neighborhood: "centro",
    categories: ["monumento", "museo"],
    location: { lat: 35.88958, lng: -5.306493 },
    summary: "Un hammam de los siglos XII y XIII con sus salas fría, templada y caliente.",
    description:
      "Están en la Plaza de la Paz. Se distinguen el patio de entrada, las salas de baño y, bajo el suelo de la caliente, las galerías por donde pasaba el aire que la calentaba.",
    tip: equipo("El horario de visita es corto: míralo antes de ir."),
    indoor: true,
    howTo: "En la Plaza de la Paz, a 15 minutos andando de la Plaza de África.",
    photo: commons("/img/lugares/banos-arabes.webp", "Interior de los Baños Árabes de Ceuta.jpg", "Marek", "CC BY 3.0", "Sala abovedada de los baños con arcos de ladrillo"),
    more: `En su época los llamaban hammam. Servían para lavarse, pero también para purificarse antes de rezar y para charlar con los vecinos: eran un sitio de encuentro y de ocio.

El baño se hacía por orden: de la sala fría a la templada y de ahí a la caliente, la más compleja de las tres.

En el siglo XIV se amplió con otra sala fría. Los arqueólogos encontraron también la caldera y la leñera, aunque hoy no se ven. Se restauró y se abrió como museo en 2006.`,
    sources: [SRC.spainBanos, SRC.trendencias, SRC.patBanos],
  }),
  place({
    slug: "sinagoga-bet-el",
    name: "Sinagoga Bet El",
    neighborhood: "centro",
    categories: ["monumento"],
    location: { lat: 35.887069, lng: -5.307046 },
    summary: "La sinagoga de Ceuta, en la calle Sargento Coriat. Se visita con cita previa.",
    description: "Se construyó en 1971 uniendo tres sinagogas más pequeñas. Su gran fiesta es Janucá, ocho días en diciembre.",
    tip: equipo("Es un lugar de culto: si quieres verla por dentro, pide cita antes."),
    howTo: "Calle Sargento Coriat, a 15 minutos andando de la Plaza de África.",
    photo: commons("/img/lugares/sinagoga-bet-el.webp", "Sinagoga de Bet El.jpg", "Marek", "CC BY 3.0", "Fachada clara de la sinagoga en una esquina"),
    more: `En la sala de oración están el arca, donde se guardan los rollos de la Torá, y la bimá, desde donde se lee. Hombres y mujeres rezan por separado.

Janucá empieza encendiendo una januquiá de nueve brazos junto a representantes de las cuatro culturas. Después hay buñuelos con chocolate caliente y latkes, unas tortitas de patata. Apellidos como Alfón, Bentolila, Chocrón, Gabizón o Benhamú siguen siendo comunes en Ceuta.`,
    sources: [SRC.repsolReligiones],
  }),
  place({
    slug: "templo-hindu",
    name: "Templo Hindú",
    neighborhood: "centro",
    categories: ["monumento"],
    location: { lat: 35.887647, lng: -5.306013 },
    summary: "Templo de estilo rajastaní con el interior de madera, en la calle Echegaray.",
    description:
      "Se levantó en 2007. En Diwali, la fiesta de la luz (entre octubre y noviembre), el centro se ilumina. También se celebran Holi y una procesión por Ganesha que acaba en el mar.",
    tip: equipo("Es un lugar de culto: entra en silencio y pregunta antes de hacer fotos."),
    howTo: "Calle Echegaray, a 16 minutos andando de la Plaza de África.",
    photo: commons("/img/lugares/templo-hindu.webp", "Templo hindú de Ceuta.jpg", "sksachin", "CC BY 2.0", "Fachada rosada del templo hindú con puerta de rejas verdes"),
    more: `La fachada es de granito rosa tallado en Málaga. Dentro hay figuras de Ganesha y Durga talladas en mármol.

Los primeros hindúes, de la región del Sind, llegaron a finales del siglo XIX desde Gibraltar y Tánger. Muchos más vinieron en 1947, tras la independencia de la India. En 2019 vivían en Ceuta unos 700, de unos 30.000 en toda España.

En la procesión por el nacimiento de Ganesha, la comitiva para en el Santuario de la Virgen de África y en la hornacina del Cristo del Puente. Al final sale en barco para dejar en el mar una figura de barro del dios.`,
    sources: [SRC.repsolReligiones],
  }),
  place({
    slug: "puerta-califal",
    name: "Puerta Califal",
    neighborhood: "centro",
    categories: ["monumento", "museo"],
    location: { lat: 35.8886, lng: -5.318 },
    checkInRadius: 100,
    summary: "La puerta de la ciudad árabe del siglo X, escondida dentro de las Murallas Reales.",
    description:
      "Era la entrada principal a la medina. Un arco de herradura, dos torres y trozos de la muralla omeya han llegado hasta hoy porque los portugueses construyeron encima.",
    tip: equipo("Se entra con visita guiada gratuita y hay que apuntarse antes en Turismo de Ceuta."),
    indoor: true,
    howTo: "En las Murallas Reales, a 2 minutos andando de la Plaza de África.",
    more: `La muralla se empezó en el año 957 por orden del califa Abderramán III y se acabó en 962, con su hijo Al-Hakam II. A mediados del siglo XVI los portugueses levantaron la Muralla Real aprovechando la árabe. La puerta quedó tapiada dentro y nadie volvió a verla hasta 2002.

Debajo hay más Ceuta todavía. Desde unas plataformas de cristal se ven restos romanos de los siglos I y II: una pileta para salar pescado, un horno de ánforas y un canal de agua.`,
    sources: [SRC.turisticaCalifal, SRC.turismoCalifal],
  }),
  place({
    slug: "iglesia-de-san-francisco",
    name: "Iglesia de San Francisco",
    neighborhood: "centro",
    categories: ["monumento"],
    location: { lat: 35.88732, lng: -5.308821 },
    summary: "Iglesia amarilla de dos torres junto a la Plaza de los Reyes, con retablos barrocos en verde y oro.",
    description: "Es lo que queda del convento de los franciscanos descalzos. Se empezó en 1712 y se bendijo en 1723, dedicada a la Santa Cruz.",
    indoor: true,
    howTo: "Junto a la Plaza de los Reyes, al lado de la Casa de los Dragones. A 12 minutos andando de la Plaza de África.",
    photo: commons("/img/lugares/iglesia-de-san-francisco.webp", "Iglesia de San Francisco (Ceuta).jpg", "CarlosVdeHabsburgo", "CC BY-SA 4.0", "Iglesia amarilla de San Francisco con sus dos torres"),
    more: `Dentro, fíjate en la Virgen de las Penas, que se atribuye al escultor Blas Molner, y en las portadas de estuco: por ahí se pasaba al convento y al hospital.

Las dos torres son mucho más jóvenes que la iglesia. Se levantaron en los años cuarenta del siglo XX, con proyecto de José Antón-Pacheco García, en el sitio de dos espadañas. En octubre de 2014 reabrió después de más de cinco años de obras.`,
    sources: [SRC.patFrancisco, SRC.faroFrancisco, SRC.faroFranciscoAbre],
  }),
  // Monte Hacho
  place({
    slug: "fortaleza-del-hacho",
    name: "Fortaleza del Monte Hacho",
    neighborhood: "monte-hacho",
    categories: ["monumento", "vistas"],
    location: { lat: 35.89616, lng: -5.29066 },
    summary: "Lo más alto de la península de Almina, con el Estrecho a tus pies.",
    description: "Desde el Monte Hacho hay panorámicas de toda Ceuta y del Estrecho de Gibraltar.",
    howTo: "En lo alto del Monte Hacho, a unos 2,5 km de la Plaza de África. Sube en coche o taxi, o andando si te apetece cuesta.",
    photo: commons("/img/lugares/fortaleza-del-hacho.webp", "Fortaleza de Monte Hacho, en Ceuta.jpg", "Esteban Romero", "CC BY-SA 2.0", "La fortaleza en la cima verde del Monte Hacho"),
    more: `El Monte Hacho mide 204 metros. Hay quien dice que es una de las Columnas de Hércules, la del lado africano, frente al Peñón de Gibraltar. La otra candidata es el Yebel Musa, en Marruecos.

La fortaleza la empezaron los bizantinos y la ampliaron árabes, portugueses y españoles. Hoy la ocupa el Ejército, así que se ve desde fuera.

Los antiguos lo llamaban Abyla. Otra leyenda cuenta que el titán Atlas separó Europa y África apoyándose en dos columnas: Calpe, que es Gibraltar, y Abyla.`,
    sources: [SRC.spainCultura, SRC.wikiHacho, SRC.faroLeyendas],
  }),
  place({
    slug: "ermita-de-san-antonio",
    name: "Ermita de San Antonio",
    neighborhood: "monte-hacho",
    categories: ["monumento", "vistas"],
    location: { lat: 35.89938, lng: -5.29383 },
    summary: "Ermita y mirador. Cada 13 de junio se llena por la romería.",
    description:
      "Desde la explanada se ve la ciudad entera. El 13 de junio, festivo en Ceuta, hay misa, procesión por el pinar y reparto de panecillos bendecidos.",
    howTo: "En el Monte Hacho, a unos 2,4 km de la Plaza de África. Mejor en coche o taxi.",
    photo: commons("/img/lugares/ermita-de-san-antonio.webp", "Ermita de San Antonio (Ceuta).jpg", "CarlosVdeHabsburgo", "CC BY-SA 4.0", "La ermita blanca de San Antonio rodeada de pinos"),
    more: `La construyeron los portugueses en el siglo XVII. En los años sesenta del siglo XX se reformó y se reconstruyó casi entera.`,
    sources: [SRC.romeria, SRC.wikiErmita],
  }),
  place({
    slug: "castillo-del-desnarigado",
    name: "Castillo del Desnarigado",
    neighborhood: "monte-hacho",
    categories: ["museo", "monumento"],
    location: { lat: 35.89472, lng: -5.28136 },
    summary: "Fuerte costero del siglo XIX junto al mar, con museo militar y vistas a la bahía sur.",
    description: "Dentro hay salas dedicadas a Ingenieros, Caballería y Artillería.",
    indoor: true,
    howTo: "En la punta este del Monte Hacho, a unos 3 km de la Plaza de África. Mejor en coche o taxi.",
    photo: commons(
      "/img/lugares/castillo-del-desnarigado.webp",
      "Castillo del Desnarigado y faro Punta Almina, Ceuta, España, 2015-12-10, DD 38.JPG",
      "Diego Delso, delso.photo",
      "CC BY-SA 4.0",
      "Costa del Monte Hacho con el castillo y el faro al fondo",
    ),
    more: `El nombre viene de un pirata berberisco al que llamaban «el Desnarigado» y que andaba por estas costas hacia 1417. Se dice que le faltaba la nariz, aunque no se sabe bien por qué.

El castillo actual es de 1863 o 1864 y está levantado sobre un fuerte del siglo XVII. Se restauró en 1984. Hoy es el Museo Histórico Militar, con seis salas.`,
    sources: [SRC.balearia, SRC.faroDesnarigado, SRC.patDesnarigado],
  }),
  place({
    slug: "faro-de-punta-almina",
    name: "Faro de Punta Almina",
    neighborhood: "monte-hacho",
    categories: ["vistas"],
    location: { lat: 35.8982, lng: -5.28065 },
    summary: "El faro en la punta este. África a un lado, Europa al otro.",
    howTo: "En la punta este del Monte Hacho, a unos 3,5 km de la Plaza de África. Mejor en coche o taxi.",
    photo: commons("/img/lugares/faro-de-punta-almina.webp", "Faro de Ceuta.jpg", "carlos corzo", "CC BY-SA 3.0", "Faro blanco de Punta Almina entre vegetación"),
    more: `La torre se construyó en 1851 y el faro se encendió el 1 de diciembre de 1855. Mide 16 metros, pero como está en lo alto del monte su luz sale a unos 148 metros sobre el mar y llega a 22 millas náuticas.

Costó 462.000 reales. Parte la pagaron los duques de Montpensier, que impulsaron la obra.`,
    sources: [SRC.wikiFaro],
  }),
  place({
    slug: "fuerte-de-san-amaro",
    name: "Fuerte de San Amaro",
    neighborhood: "monte-hacho",
    categories: ["monumento"],
    location: { lat: 35.897689, lng: -5.298672 },
    summary: "Un pequeño fuerte de costa del siglo XVIII que vigilaba la playa de San Amaro. Se ve desde fuera.",
    description:
      "Lo más llamativo es su torre en forma de cono cortado: los cañones iban arriba, en la terraza. Unos siete metros más abajo tenía una segunda batería, más ancha.",
    howTo: "En la avenida de San Amaro, a 32 minutos andando de la Plaza de África por la costa norte.",
    photo: commons("/img/lugares/fuerte-de-san-amaro.webp", "Fachada principal del Castillo de San Amaro.jpg", "Rocioampi", "CC BY-SA 4.0", "Puerta principal del fuerte de San Amaro entre palmeras"),
    more: `Aquí la costa cambia: hacia el oeste hay playa y hacia el este empiezan las rocas del Hacho. Como no había ningún alto donde ponerlo, hubo que darle forma al terreno para que dominara la cala.

En marzo de 2026 la Ciudad aprobó el dinero para restaurarlo. El plan es convertirlo en un espacio cultural con cafetería.`,
    sources: [SRC.patAmaro, SRC.faroAmaro, SRC.tvAmaro],
  }),
  place({
    slug: "playa-del-sarchal",
    name: "Playa del Sarchal",
    neighborhood: "monte-hacho",
    categories: ["playa"],
    location: { lat: 35.886861, lng: -5.300278 },
    summary: "Cala de piedras a los pies del Monte Hacho, en la bahía sur.",
    howTo: "Bajando por la cara sur del Hacho, a unos 25 minutos andando de la Plaza de África.",
    photo: commons("/img/lugares/playa-del-sarchal.webp", "Playa del Sarchal, Ceuta (2).jpg", "Mario Sánchez Bueno", "CC BY-SA 2.0", "Cala rocosa de agua azul vista desde arriba"),
  }),
  // Puerto y La Ribera
  place({
    slug: "estacion-maritima",
    name: "Estación Marítima",
    neighborhood: "puerto",
    categories: ["llegada"],
    location: { lat: 35.89359, lng: -5.32134 },
    summary: "Donde empieza todo si llegas en ferry.",
    description: "Al salir te recibe un Hércules de bronce de unos 7 metros, obra de Ginés Serrán. Hasta noviembre de 2025 estaba en la bocana del puerto, en el muelle de La Puntilla.",
    checkInRadius: 150,
    howTo: "La Plaza de África queda a 11 minutos andando: sigue la costa hacia el este.",
    photo: commons("/img/lugares/estacion-maritima.webp", "Hércules y las Columnas.jpg", "Xemenendura", "CC BY-SA 4.0", "Avenida con palmeras junto al puerto y la escultura de Hércules"),
    more: `El nombre de Ceuta viene del latín «Septem Fratres», los siete hermanos, por las siete colinas que rodean la ciudad. Se quedó en Septem, luego en Sebta y al final en Ceuta.

A los ceutíes se les llama caballas, como el pescado. Y si te fijas en la bandera de la ciudad, verás que es igual que la de Lisboa: un recuerdo de los siglos portugueses.`,
    sources: [SRC.spainCultura, SRC.wikiCeuta, SRC.faroHercules, SRC.faroHerculesPuntilla],
  }),
  place({
    slug: "parque-maritimo",
    name: "Parque Marítimo del Mediterráneo",
    neighborhood: "puerto",
    categories: ["ocio"],
    location: { lat: 35.88981, lng: -5.30914 },
    summary: "Piscinas de agua salada junto a la muralla.",
    description: "Obra de César Manrique: piscinas de agua de mar, palmeras, cascadas y hamacas frente al Mediterráneo.",
    howTo: "A 12 minutos andando de la Plaza de África, por el lado de la bahía norte.",
    photo: commons("/img/parque-maritimo.webp", "Parque Marítimo del Mediterráneo (Ceuta).jpg", "CarlosVdeHabsburgo", "CC BY-SA 4.0", "Piscinas y palmeras del Parque Marítimo junto al mar"),
    more: `Tiene unos 56.000 metros cuadrados y tres lagos de agua salada que se filtra directamente del mar. En verano son para bañarse.

En medio hay un edificio que imita las Murallas Reales y el foso de San Felipe, con casino, restaurante y discoteca. Se abrió en 1995, casi tres años después de la muerte de César Manrique, y dentro hay una exposición sobre él.`,
    sources: [SRC.spainCultura, SRC.spainCeuta, SRC.wikiParque, SRC.spainParque],
  }),
  place({
    slug: "playa-la-ribera",
    name: "Playa de La Ribera",
    neighborhood: "puerto",
    categories: ["playa"],
    location: { lat: 35.88694, lng: -5.31528 },
    summary: "Playa urbana a dos pasos de las murallas.",
    bestWithWind: "poniente",
    howTo: "A 3 minutos andando de la Plaza de África, bajando hacia la bahía sur.",
    photo: commons("/img/playa-ribera.webp", "Playa de la Ribera, Murallas Reales y catedral de Ceuta.jpg", "Jaro Varga", "CC BY-SA 3.0", "Playa de La Ribera con las murallas y la catedral detrás"),
    more: `Es de arena fina, muy urbana y suele estar llena. Está en la bahía sur, la del Mediterráneo, donde el agua suele estar más tranquila y templada que en la bahía norte.

En 2017 renovó la bandera azul por undécimo año seguido. Es el distintivo que premia la calidad del agua, los servicios y la seguridad de una playa.`,
    sources: [SRC.baleariaPlayas, SRC.faroBandera],
  }),
  place({
    slug: "playa-el-chorrillo",
    name: "Playa de El Chorrillo",
    neighborhood: "puerto",
    categories: ["playa"],
    location: { lat: 35.885, lng: -5.3225 },
    summary: "La playa grande del sur, con paseo.",
    bestWithWind: "levante",
    howTo: "A 11 minutos andando de la Plaza de África, siguiendo la bahía sur hacia el oeste.",
    photo: commons("/img/lugares/playa-el-chorrillo.webp", "Playa del Chorrillo, Ceuta, al atardecer.jpg", "Mario Sánchez Bueno", "CC BY-SA 2.0", "Playa del Chorrillo al atardecer con el monte al fondo"),
    more: `Mide unos 1.300 metros. Está en la bahía sur, con el agua tranquila y templada.

Igual que La Ribera, en 2017 renovó la bandera azul por undécimo año seguido. Es el distintivo que premia la calidad del agua, los servicios y la seguridad de una playa.`,
    sources: [SRC.baleariaPlayas, SRC.faroBandera],
  }),
  place({
    slug: "mezquita-muley-el-mehdi",
    name: "Mezquita Muley El Mehdi",
    neighborhood: "puerto",
    categories: ["monumento"],
    location: { lat: 35.8855, lng: -5.324722 },
    summary: "La mezquita más antigua de la ciudad (1940), en la Avenida de África.",
    description: "Se renovó hace unos años y su patio se ve desde la calle.",
    tip: equipo("Es un lugar de oración: mírala desde fuera con respeto, sobre todo a la hora del rezo."),
    howTo: "Avenida de África, junto a la playa de El Chorrillo. A 13 minutos andando de la Plaza de África.",
    photo: commons("/img/lugares/mezquita-muley-el-mehdi.webp", "Mezquita Muley El Mehdi, Ceuta.jpg", "Mario Sánchez Bueno", "CC BY-SA 2.0", "Alminar blanco y verde de la mezquita"),
    more: `Casi la mitad de la gente de Ceuta es musulmana. Según la Guía Repsol, en la ciudad hay 42 mezquitas.

Al acabar el Ramadán se celebra el Aid el Seguir, con un gran desayuno en familia y visitas a los vecinos. Unos 70 días después llega el Aid el Kebir, la fiesta del cordero, que en Ceuta es festivo.`,
    sources: [SRC.repsolReligiones, SRC.repsolMusulmana],
  }),
  place({
    slug: "antigua-estacion-del-tren",
    name: "Antigua estación del tren",
    neighborhood: "puerto",
    categories: ["monumento", "museo"],
    location: { lat: 35.891293, lng: -5.322522 },
    summary: "De aquí salía el tren a Tetuán. Hoy es un centro cultural con una locomotora de 1917.",
    description:
      "Se construyó entre 1916 y 1918 al estilo de Tetuán: paredes blancas, cerámica verde y cuatro torrecillas que parecen alminares.",
    indoor: true,
    howTo: "En la avenida de Madrid, a 5 minutos andando de la Estación Marítima y a 10 de la Plaza de África.",
    photo: commons("/img/lugares/antigua-estacion-del-tren.webp", "Estación de tren de Ceuta 00.jpg", "Xemenendura", "CC BY-SA 4.0", "Locomotora negra en el andén cubierto de la antigua estación"),
    more: `La inauguró el infante Carlos de Borbón el 10 de mayo de 1918. La línea Ceuta-Tetuán funcionó unos 40 años.

Tras una restauración de casi 20 años, reabrió el 27 de septiembre de 2022 como Centro Cultural Estación del Ferrocarril. En el andén está la Ceuta n.º 1, una locomotora de la casa ALCO.`,
    sources: [SRC.patEstacion, SRC.faroEstacion],
  }),
  // Campo exterior
  place({
    slug: "murallas-merinies",
    name: "Murallas Meriníes",
    neighborhood: "campo-exterior",
    categories: ["monumento"],
    location: { lat: 35.890026, lng: -5.332178 },
    summary: "Unos 500 metros de muralla medieval y la Puerta de Fez entre dos torres.",
    description:
      "Las levantaron los meriníes en la Edad Media. De los 1.500 metros que tenía solo queda el lado oeste. Es Bien de Interés Cultural desde 1985.",
    howTo: "A 23 minutos andando de la Plaza de África, hacia el oeste. Desde la Estación Marítima, unos 18.",
    photo: commons("/img/lugares/murallas-merinies.webp", "Murallas meriníes de Ceuta.jpg", "carlos corzo", "CC BY-SA 3.0", "Lienzo de muralla de tapial con torres cuadradas"),
    more: `Se atribuyen al sultán meriní Abu Said Uthman II. Servían de ciudadela y de refugio para las tropas que tenían que pasar la noche fuera de la ciudad medieval.

La Puerta de Fez queda entre dos torres gemelas, y a lo largo de la muralla hay varios bastiones.`,
    sources: [SRC.wikiMerinies],
  }),
  place({
    slug: "mirador-de-isabel-ii",
    name: "Mirador de Isabel II",
    neighborhood: "campo-exterior",
    categories: ["vistas"],
    location: { lat: 35.89281, lng: -5.36368 },
    summary: "La mejor foto de Ceuta entera, con el Hacho al fondo.",
    howTo: "A unos 4 km del centro, en el monte. Mejor en coche o taxi.",
    photo: commons(
      "/img/ceuta-panoramica.webp",
      "Panóramica de Ceuta desde el mirador de Isabel II.jpg",
      "Mario Sánchez Bueno",
      "CC BY-SA 2.0",
      "Panorámica de Ceuta entre dos bahías con el Monte Hacho al fondo",
    ),
    more: `Desde aquí se ven la ciudad entera y el Estrecho, donde se juntan el Atlántico y el Mediterráneo. Se sube por la carretera de García Aldave, la N-354.

Los fines de semana mucha gente de Ceuta viene a comer al campo. Y el 1 de noviembre es el Día de la Mochila: el día de salir al monte con la comida a cuestas.`,
    sources: [SRC.lpMirador],
  }),
  place({
    slug: "torre-de-isabel-ii",
    name: "Torre de Isabel II",
    neighborhood: "campo-exterior",
    categories: ["monumento", "vistas"],
    location: { lat: 35.892391, lng: -5.365482 },
    summary: "Parece un castillo medieval, pero es del siglo XIX: almenas, foso y puente frente al mirador.",
    description:
      "Es una torre redonda de dos plantas, con patio interior y foso seco. Vigilaba la frontera después de la guerra de 1859-1860 con Marruecos.",
    howTo: "Frente al Mirador de Isabel II, en la carretera de García Aldave. Mejor en coche o taxi.",
    photo: commons("/img/lugares/torre-de-isabel-ii.webp", "Torre de Isabel II.jpg", "CarlosVdeHabsburgo", "CC BY-SA 4.0", "Torre redonda de piedra con almenas y una escalera hasta la puerta"),
    more: `Según los papeles militares se construyó entre 1871 y 1880, con una parada de tres años. La diseñó el ingeniero Mendicuti para 40 soldados.

No está sola: se levantaron nueve fuertes como este en los montes de Ceuta y quedan siete. Los llaman «neomedievales» porque imitan a los castillos antiguos.

También guarda una historia dura. Desde julio de 1936 fue prisión, y después campo de concentración para presos republicanos, hasta 1941.`,
    sources: [SRC.patTorre, SRC.fuertes, SRC.wikiTorre],
  }),
  place({
    slug: "mezquita-sidi-embarek",
    name: "Mezquita Sidi Embarek",
    neighborhood: "campo-exterior",
    categories: ["monumento"],
    location: { lat: 35.885008, lng: -5.342166 },
    summary: "La mezquita más grande de Ceuta, junto a un antiguo morabito, en Los Rosales.",
    description: "Es un lugar santo para los musulmanes de Ceuta. Al lado están el morabito, que es la tumba de un santo, y el cementerio musulmán.",
    tip: equipo("Es un lugar de oración y de duelo: míralo desde fuera, en silencio y sin hacer fotos a la gente."),
    howTo: "Calle Capitán Claudio Vázquez, a unos 3 km de la Plaza de África. Mejor en coche o taxi.",
    photo: commons("/img/lugares/mezquita-sidi-embarek.webp", "En Ceuta, sí 24 - Mezquita Sidi Embarek.jpg", "JJ Producciones", "CC BY 3.0", "Mezquita blanca y verde con su alminar"),
    more: `En el morabito descansa Sidi Muhammad Al Mubarek, que murió en el siglo XV. Muchos vecinos le atribuyen milagros. El edificio puede ser del siglo XVIII y está muy restaurado.

La mezquita se hizo en 1940, con planos de José María Tejero, el arquitecto municipal. De aquella solo queda el alminar, blanco y verde. La sala de oración es nueva, de las arquitectas Ana Sales y María Teresa Cerdeira.`,
    sources: [SRC.patEmbarek, SRC.repsolMusulmana],
  }),
  place({
    slug: "playa-de-benitez",
    name: "Playa de Benítez",
    neighborhood: "campo-exterior",
    categories: ["playa"],
    location: { lat: 35.89667, lng: -5.33778 },
    summary: "Playa tranquila en la bahía norte.",
    howTo: "A 25 minutos andando de la Estación Marítima, siguiendo la costa hacia el oeste.",
    photo: commons("/img/lugares/playa-de-benitez.webp", "Playa de Benítez y el Estrecho.jpg", "Xemenendura", "CC BY-SA 4.0", "Playa de Benítez con barcos en el Estrecho"),
    more: `Tiene arena mezclada con grava y cantos rodados. Es una playa de barrio, muy de la gente de Ceuta.

En la bahía norte el agua suele estar más fría y con más oleaje que en la sur.`,
    sources: [SRC.baleariaPlayas],
  }),
  place({
    slug: "calamocarro",
    name: "Calamocarro",
    neighborhood: "campo-exterior",
    categories: ["naturaleza"],
    location: { lat: 35.91222, lng: -5.35778 },
    summary: "Pinar y cala para escaparse del centro.",
    howTo: "A unos 4 km del centro por la carretera de la costa norte. Mejor en coche o taxi.",
    photo: commons("/img/lugares/calamocarro.webp", "Calamocarro desde el este.jpg", "Xemenendura", "CC BY-SA 4.0", "La cala de Calamocarro con el agua turquesa y el monte detrás"),
    more: `La playa mide unos 650 metros de largo y unos 15 de ancho. La zona está protegida como ZEPA, una zona especial de protección para las aves.

Esta costa es buena para ver la puesta de sol. Un poco más allá, en Benzú, hay cafetines para tomarse un té moruno junto al mar.`,
    sources: [SRC.wikiCalamocarro, SRC.baleariaPlayas],
  }),
  place({
    slug: "benzu-mujer-muerta",
    name: "Benzú y la Mujer Muerta",
    neighborhood: "campo-exterior",
    categories: ["vistas"],
    location: { lat: 35.916111, lng: -5.373056 },
    summary: "Desde aquí, el monte Musa dibuja el perfil de una mujer tumbada: la Mujer Muerta.",
    description:
      "Benzú es la barriada del extremo oeste de Ceuta, con vistas al Estrecho y cafetines donde se sirve té moruno.",
    tip: equipo("Ven al atardecer: la silueta de la Mujer Muerta se ve mejor a contraluz."),
    checkInRadius: 150,
    howTo: "A unos 6 km del centro por la carretera de la costa norte. Mejor en coche o taxi.",
    photo: commons("/img/lugares/benzu-mujer-muerta.webp", 'La "mujer muerta" en su extensión.jpg', "Hansi_2010", "CC BY-SA 3.0", "Montañas que forman la silueta de la Mujer Muerta sobre el mar"),
    more: `El monte que forma la silueta es el Yebel Musa, en Marruecos. Mide 842 metros y está a unos 22 km de Ceuta. Visto desde Benzú parece una mujer tumbada boca arriba: de ahí el nombre.

Según la leyenda, Hércules partió una montaña en dos: una mitad es el Peñón de Gibraltar y la otra, el Yebel Musa. En primavera y otoño pasan por aquí muchas aves que cruzan el Estrecho, como rapaces, grullas y cigüeñas.

Hay otra leyenda, la de la Odisea: la ninfa Calipso se quedó esperando a Ulises y acabó convertida en piedra. Esa sería la mujer tumbada que ves.`,
    sources: [SRC.repsolMusulmana, SRC.wikiMusa, SRC.faroOgigia],
  }),
  // Costumbres ("Haz como un local")
  place({
    slug: "te-moruno",
    kind: "custom",
    name: "Tómate un té moruno",
    categories: ["sabores"],
    summary: "Con hierbabuena y bien dulce. Vale en cualquier sitio que lo sirva.",
    description: "En los cafetines de Hadú y Benzú es lo normal. A veces llega acompañado de dulces árabes.",
    checkInRadius: 0,
    photo: commons("/img/lugares/te-moruno.webp", "Té moruno en el puerto de Ceuta.JPG", "Thunderbolt u2", "CC BY-SA 4.0", "Vaso de té moruno con hierbabuena en una terraza del puerto"),
    more: `Es té verde con hierbabuena fresca y azúcar, y por aquí se toma bastante dulce. En algunos sitios lo preparan sobre carbón, en una tetera de cobre.

A veces lo sirven varias veces de la misma tetera: el primer vaso sale más amargo y los siguientes, más dulces. Va bien con dulces como los cuernos de gacela, de almendra con agua de azahar y canela, o las chebakías, parecidas a los pestiños.`,
    sources: [SRC.repsolMusulmana, SRC.spainCultura],
  }),
  place({
    slug: "campero",
    kind: "custom",
    name: "Cómete un campero",
    categories: ["sabores"],
    summary: "El bocadillo de Ceuta. El clásico es de corazones de pollo con adobo moruno y alioli.",
    description: "Es un icono de la comida popular ceutí. Cada barrio tiene su favorito.",
    checkInRadius: 0,
    photo: commons("/img/lugares/campero.webp", "Bocadillo de corazones.jpg", "Thunderbolt u2", "CC BY-SA 4.0", "Bocadillo de corazones de pollo con salsa"),
    more: `La estrella son los corazones de pollo: pequeños, carnosos y con un sabor intenso. Se maceran con ajo, perejil o especias, se hacen a la plancha y van al pan con queso fundido o huevo.

En Málaga también hay campero, pero allí suele llevar pollo empanado, jamón york o huevo. El de corazones es el de Ceuta.`,
    sources: [SRC.spainCultura, SRC.faroCampero],
  }),
  place({
    slug: "pinchitos",
    kind: "custom",
    name: "Pide unos pinchitos morunos",
    categories: ["sabores"],
    summary: "Uno de los orgullos de Ceuta. Los ponen en casi todos los bares.",
    description: "Carne adobada con especias, de ternera, pollo o cordero, en barra, en palillo o sueltos.",
    checkInRadius: 0,
    photo: commons("/img/lugares/pinchitos.webp", "Pinchos Morunos Ceuta.jpg", "Thunderbolt u2", "CC BY-SA 3.0", "Plato con pinchitos morunos recién hechos"),
    more: `El adobo lleva cebolla, limón y especias como la cúrcuma. Para que cojan bien el sabor, la carne se corta en dados y se deja reposar en el adobo.

También los hay de corazón de pollo. Cada sitio guarda su mezcla de especias, pero suele llevar jengibre, ras el hanut, orégano, tomillo y laurel, entre otras.`,
    sources: [SRC.faroPinchos, SRC.repsolMusulmana],
  }),
  place({
    slug: "batido-de-aguacate",
    kind: "custom",
    name: "Bébete un batido de aguacate",
    categories: ["sabores"],
    summary: "Aguacate y plátano, bien espeso. El remate de cualquier día en Ceuta.",
    description: "Hay versiones con frutos secos y amlou, una crema de almendra. Algunos lo llaman zah zah.",
    checkInRadius: 0,
    photo: commons("/img/lugares/batido-aguacate.webp", "Sa sa batido.jpeg", "Xemenendura", "CC BY-SA 3.0", "Vaso de batido verde de aguacate con frutos secos por encima"),
    more: `La versión grande, el zah zah, lleva aguacate, plátano, pera, kiwi u otra fruta, almendra molida y cacahuete. Abajo va un flan de huevo y arriba, amlou: almendra picada con aceite de argán y miel.

Hay quien le añade sirope de fresa o de caramelo.`,
    sources: [SRC.spainCultura, SRC.repsolMusulmana],
  }),
  place({
    slug: "salazones",
    kind: "custom",
    name: "Prueba los salazones",
    categories: ["sabores"],
    summary: "Huevas, lomos de bonito y volaores secados al aire, como se hace a este lado del Estrecho.",
    checkInRadius: 0,
    photo: commons("/img/lugares/salazones.webp", "Secadero de pescado en Ceuta.JPG", "Thunderbolt u2", "CC BY-SA 4.0", "Pescados abiertos colgados al sol en un secadero"),
    more: `Se secan al aire libre, colgados en las volaeras de la Almadraba, una forma de hacerlo propia de este lado del Estrecho. Cada pieza de bonito se protege con una red.

Es una tradición de miles de años: hay rastro de salazones fenicias y romanas, y en el museo de la Basílica Tardorromana puedes ver dónde se hacían. A principios del siglo XX daban trabajo a hasta 2.000 personas en Ceuta. Hay quien los llama «el jamón del mar».`,
    sources: [SRC.faroVolaeras, SRC.spainBasilica],
  }),
  place({
    slug: "trenzas-de-agustina",
    kind: "custom",
    name: "Prueba las trenzas de Agustina",
    categories: ["sabores"],
    summary: "Masa frita en trenza, bañada en miel y con frutos secos por encima. El dulce de Ceuta.",
    description: "Lleva harina, huevo, aceite, piel de cítricos y anís, y a veces crema pastelera.",
    checkInRadius: 0,
    sources: [SRC.spainCocina],
  }),
  // Eventos que se repiten cada año
  place({
    slug: "romeria-san-antonio-2027",
    series: "romeria-san-antonio",
    kind: "event",
    name: "Romería de San Antonio",
    neighborhood: "monte-hacho",
    categories: ["evento"],
    location: { lat: 35.89938, lng: -5.29383 },
    summary: "Día de campo en el Monte Hacho: misa, procesión por el pinar y panecillos bendecidos.",
    description: "Es cada 13 de junio, festivo local. Los actos son gratis. Lleva agua, crema solar y calzado cómodo.",
    startsAt: "2027-06-13T09:00:00+02:00",
    endsAt: "2027-06-13T21:00:00+02:00",
    howTo: "Los romeros se juntan en la entrada del Parque de San Amaro y suben a la ermita.",
    sources: [SRC.romeria],
  }),
  place({
    slug: "fiestas-patrona-2027",
    series: "fiestas-patrona",
    kind: "event",
    name: "Fiestas de la Virgen de África",
    neighborhood: "centro",
    categories: ["evento"],
    location: { lat: 35.88884, lng: -5.3166 },
    summary: "La patrona sale a la calle: ofrenda de flores el 4 de agosto y procesión el 5.",
    startsAt: "2027-08-04T18:00:00+02:00",
    endsAt: "2027-08-05T23:00:00+02:00",
    howTo: "Todo pasa alrededor del santuario, en la Plaza de África.",
    sources: [SRC.patrona],
  }),
  ...eventosCeuta,

  // Comercio local (piloto). Sale por méritos: nadie paga por salir en el mapa. No cuenta para barrios ni niveles.
  // Datos de prensa de 2021 y de BuscaCeuta: confirmar con la tienda dirección, horario y la ventaja antes de publicar.
  place({
    slug: "baharat",
    kind: "shop",
    name: "Baharat",
    neighborhood: "centro",
    categories: ["comercio", "cafe-te", "alimentacion"],
    // BuscaCeuta (C. Beatriz de Silva, 5). La prensa de 2021 la sitúa al final de la calle Real. [PENDIENTE: confirmar sitio exacto]
    location: { lat: 35.88727, lng: -5.30792 },
    checkInRadius: 50,
    indoor: true,
    summary: "Tienda familiar de café, tés y especias a granel en el centro.",
    description:
      "Abrió en enero de 2021. Su nombre significa «mezcla de especias» en árabe y tiene unas 50, además de 25 tés, 6 cafés, 19 mieles, frutos secos y harinas. Se compra a granel, al peso.",
    howTo: "En el centro, al final de la calle Real. [PENDIENTE: confirmar dirección y horario con la tienda]",
    more: `Es un negocio familiar. Antes tenían un almacén en el polígono del Tarajal, que cerró con el cierre de la frontera, y se atrevieron con una tienda en el centro.

Las especias vienen de Kif-Kif, de Melilla, que las muele desde 1905. En la decoración hay morteros antiguos de latón y cobre y cestas de mimbre, y trabajan para quitar el plástico de los envases.`,
    sources: [SRC.faroBaharat, SRC.puebloBaharat, SRC.buscaBaharat],
    shop: {
      perk: { text: "10 % en tu compra", conditions: "[PENDIENTE: confirmar con la tienda]" },
      purchases: true,
      confirmed: false,
    },
  }),
];

export const ceuta: Catalog = {
  city: {
    slug: "ceuta",
    name: "Ceuta",
    center: [-5.315, 35.891],
    zoom: 13,
    aemetMunicipio: "51001",
  },
  neighborhoods: [
    { slug: "centro", name: "Centro", color: "#00AC8D" },
    { slug: "monte-hacho", name: "Monte Hacho", color: "#EBBC2E" },
    { slug: "puerto", name: "Puerto y La Ribera", color: "#2F80ED" },
    { slug: "campo-exterior", name: "Campo exterior", color: "#33B469" },
  ],
  categories: [
    { slug: "monumento", name: "Monumento" },
    { slug: "vistas", name: "Vistas" },
    { slug: "plaza", name: "Plaza" },
    { slug: "museo", name: "Museo" },
    { slug: "playa", name: "Playa" },
    { slug: "naturaleza", name: "Naturaleza" },
    { slug: "ocio", name: "Ocio" },
    { slug: "llegada", name: "Llegada" },
    { slug: "sabores", name: "Sabores" },
    { slug: "evento", name: "Evento" },
    { slug: "comercio", name: "Comercio local" },
    { slug: "cafe-te", name: "Café y té" },
    { slug: "alimentacion", name: "Alimentación" },
    { slug: "bebe-infancia", name: "Bebé e infancia" },
    { slug: "moda", name: "Moda" },
    { slug: "hogar", name: "Hogar" },
    { slug: "salud-belleza", name: "Salud y belleza" },
    { slug: "libros-ocio", name: "Libros y ocio" },
    { slug: "restauracion", name: "Bares y restaurantes" },
  ],
  // Sin campañas activas todavía. Cuando la Cámara lance una («compra en 5 comercios»), va aquí.
  campaigns: [],
  places,
  collections: [
    {
      slug: "barrio-centro",
      name: "Centro",
      kind: "neighborhood",
      color: "#00AC8D",
      places: [
        "murallas-reales",
        "plaza-de-africa",
        "santuario-de-africa",
        "catedral",
        "basilica-tardorromana",
        "plaza-de-la-constitucion",
        "museo-del-revellin",
        "casa-de-los-dragones",
        "banos-arabes",
        "sinagoga-bet-el",
        "templo-hindu",
        "puerta-califal",
        "iglesia-de-san-francisco",
      ],
    },
    {
      slug: "barrio-monte-hacho",
      name: "Monte Hacho",
      kind: "neighborhood",
      color: "#EBBC2E",
      places: ["fortaleza-del-hacho", "ermita-de-san-antonio", "castillo-del-desnarigado", "faro-de-punta-almina", "playa-del-sarchal", "fuerte-de-san-amaro"],
    },
    {
      slug: "barrio-puerto",
      name: "Puerto y La Ribera",
      kind: "neighborhood",
      color: "#2F80ED",
      places: ["estacion-maritima", "parque-maritimo", "playa-la-ribera", "playa-el-chorrillo", "mezquita-muley-el-mehdi", "antigua-estacion-del-tren"],
    },
    {
      slug: "barrio-campo-exterior",
      name: "Campo exterior",
      kind: "neighborhood",
      color: "#33B469",
      places: ["murallas-merinies", "mirador-de-isabel-ii", "playa-de-benitez", "calamocarro", "benzu-mujer-muerta", "torre-de-isabel-ii", "mezquita-sidi-embarek"],
    },
    {
      slug: "sabores-de-ceuta",
      name: "Sabores de Ceuta",
      kind: "theme",
      color: "#ED3A3A",
      places: ["te-moruno", "campero", "pinchitos", "batido-de-aguacate", "salazones", "trenzas-de-agustina"],
    },
    {
      slug: "cuatro-culturas",
      name: "Las cuatro culturas",
      kind: "theme",
      color: "#2F80ED",
      places: ["catedral", "sinagoga-bet-el", "templo-hindu", "mezquita-muley-el-mehdi"],
    },
    {
      slug: "ruta-expres-48h",
      name: "Ruta Exprés 48 h",
      kind: "express",
      theme: "clasica",
      color: "#293241",
      places: [
        "estacion-maritima",
        "murallas-reales",
        "plaza-de-africa",
        "fortaleza-del-hacho",
        "mirador-de-isabel-ii",
        "playa-el-chorrillo",
        "te-moruno",
        "campero",
      ],
    },
    {
      slug: "ruta-paseo-centro",
      name: "Paseo por el centro",
      kind: "express",
      theme: "clasica",
      color: "#00AC8D",
      places: [
        "estacion-maritima",
        "murallas-reales",
        "playa-la-ribera",
        "catedral",
        "plaza-de-africa",
        "santuario-de-africa",
        "museo-del-revellin",
        "parque-maritimo",
        "te-moruno",
      ],
    },
    {
      slug: "ruta-museos",
      name: "Ruta de los museos",
      kind: "express",
      theme: "museos",
      color: "#2F80ED",
      places: ["basilica-tardorromana", "museo-del-revellin", "banos-arabes", "castillo-del-desnarigado"],
    },
    {
      slug: "ruta-playas",
      name: "Ruta de las playas",
      kind: "express",
      theme: "playas",
      color: "#EBBC2E",
      places: ["playa-del-sarchal", "playa-la-ribera", "playa-el-chorrillo", "playa-de-benitez", "calamocarro"],
    },
    {
      slug: "ruta-historia",
      name: "Ruta de la historia",
      kind: "express",
      theme: "historia",
      intro: "De la muralla de los meriníes a los dragones de 1905: romanos, árabes, portugueses y españoles en un paseo.",
      color: "#293241",
      places: [
        "murallas-merinies",
        "murallas-reales",
        "catedral",
        "santuario-de-africa",
        "plaza-de-africa",
        "basilica-tardorromana",
        "casa-de-los-dragones",
        "banos-arabes",
      ],
    },
    {
      slug: "ruta-leyendas",
      name: "Ruta de las leyendas",
      kind: "express",
      theme: "leyendas",
      intro: "Hércules, Atlas, Calipso, un pirata sin nariz y unos dragones que desaparecieron. La última parada, Benzú, mejor en coche.",
      color: "#7B4BB7",
      places: [
        "plaza-de-la-constitucion",
        "santuario-de-africa",
        "casa-de-los-dragones",
        "fortaleza-del-hacho",
        "castillo-del-desnarigado",
        "benzu-mujer-muerta",
      ],
    },
    {
      slug: "ruta-vuelta-al-hacho",
      name: "Vuelta al Hacho",
      kind: "express",
      theme: "deporte",
      intro: "Lo que en Ceuta llaman «darle la vuelta al Hacho»: andando o corriendo, con el mar siempre al lado y subida al faro y la fortaleza. Hay cuestas: lleva agua.",
      color: "#33B469",
      places: [
        "plaza-de-africa",
        "playa-del-sarchal",
        "castillo-del-desnarigado",
        "faro-de-punta-almina",
        "fortaleza-del-hacho",
        "ermita-de-san-antonio",
        "parque-maritimo",
      ],
    },
    navidad2026,
  ],
  levels: [
    {
      rank: 1,
      name: "Turista",
      rule: "Tu primer sello",
      unlocks: "Ver el mapa, hacer check-in y guardar en «quiero ir»",
      requirement: {},
    },
    {
      rank: 2,
      name: "Explorador",
      rule: "1 barrio completo",
      unlocks: "Retos «Haz como un local» y premios de socios",
      requirement: { completedNeighborhoods: 1 },
    },
    {
      rank: 3,
      name: "Vecino",
      rule: "3 barrios completos y 1 reto",
      unlocks: "Proponer sitios y que tu recomendación cuente",
      requirement: { completedNeighborhoods: 3, completedChallenges: 1 },
    },
    {
      rank: 4,
      name: "Caballa de honor",
      rule: "Casi toda Ceuta",
      unlocks: "Crear colecciones y salir en «Los de aquí»",
      requirement: { cityCompletion: 0.9 },
    },
  ],
};
